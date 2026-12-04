use base64::{engine::general_purpose::STANDARD, Engine};
use font_kit::source::SystemSource;
use serde::{Deserialize, Serialize};
use std::{
    collections::HashSet,
    fs,
    io::Write,
    path::{Path, PathBuf},
    sync::Mutex,
};
use tauri::{AppHandle, Manager, State};
use tauri_plugin_fs::FsExt;
use uuid::Uuid;

type CommandResult<T> = Result<T, String>;
const MAX_ASSET_BYTES: usize = 8 * 1024 * 1024;
const PNG_SIGNATURE: &[u8] = b"\x89PNG\r\n\x1a\n";

fn message(error: impl std::fmt::Display) -> String {
    error.to_string()
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct SystemFontInfo {
    family: String,
    chinese: bool,
    monospace: bool,
}

#[tauri::command]
async fn list_system_fonts() -> CommandResult<Vec<SystemFontInfo>> {
    tauri::async_runtime::spawn_blocking(|| {
        let source = SystemSource::new();
        let mut families = source.all_families().map_err(message)?;
        families.sort_by_key(|family| family.to_lowercase());
        families.dedup_by(|a, b| a.to_lowercase() == b.to_lowercase());
        Ok(families
            .into_iter()
            .map(|family| {
                let font = source
                    .select_family_by_name(&family)
                    .ok()
                    .and_then(|entry| entry.fonts().iter().find_map(|handle| handle.load().ok()));
                SystemFontInfo {
                    family,
                    chinese: font.as_ref().is_some_and(|f| {
                        ['中', '国', '字']
                            .iter()
                            .all(|c| f.glyph_for_char(*c).is_some_and(|glyph| glyph != 0))
                    }),
                    monospace: font.as_ref().is_some_and(|f| f.is_monospace()),
                }
            })
            .collect())
    })
    .await
    .map_err(message)?
}

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct CustomAssetMeta {
    id: String,
    name: String,
    mime: String,
    data_base64: String,
}

fn asset_dir(app: &AppHandle) -> CommandResult<PathBuf> {
    Ok(app.path().app_data_dir().map_err(message)?.join("assets"))
}

#[tauri::command]
fn list_custom_assets(app: AppHandle) -> CommandResult<Vec<CustomAssetMeta>> {
    let entries = match fs::read_dir(asset_dir(&app)?) {
        Ok(entries) => entries,
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => return Ok(Vec::new()),
        Err(error) => return Err(message(error)),
    };
    let mut assets = Vec::new();
    for entry in entries {
        let entry = entry.map_err(message)?;
        let path = entry.path();
        if entry.file_type().map_err(message)?.is_file()
            && path.extension().is_some_and(|ext| ext == "json")
        {
            let bytes = fs::read(path).map_err(message)?;
            assets.push(serde_json::from_slice::<CustomAssetMeta>(&bytes).map_err(message)?);
        }
    }
    assets.sort_by(|a, b| a.name.cmp(&b.name).then(a.id.cmp(&b.id)));
    Ok(assets)
}

#[tauri::command]
fn import_custom_asset(
    app: AppHandle,
    name: String,
    mime: String,
    data_base64: String,
) -> CommandResult<CustomAssetMeta> {
    if name.trim().is_empty()
        || name.chars().count() > 255
        || data_base64.len() > MAX_ASSET_BYTES.div_ceil(3) * 4
    {
        return Err("资产名称无效，或文件大小超过 8 MB。".into());
    }
    let data = STANDARD.decode(&data_base64).map_err(message)?;
    let valid = match mime.as_str() {
        "image/png" => data.starts_with(PNG_SIGNATURE),
        "image/svg+xml" => std::str::from_utf8(&data).is_ok_and(|xml| xml.contains("<svg")),
        _ => false,
    };
    if !valid || data.len() > MAX_ASSET_BYTES {
        return Err("请选择有效的 SVG 或 PNG 文件。".into());
    }
    let asset = CustomAssetMeta {
        id: Uuid::new_v4().to_string(),
        name,
        mime,
        data_base64,
    };
    let dir = asset_dir(&app)?;
    fs::create_dir_all(&dir).map_err(message)?;
    let mut file = tempfile::NamedTempFile::new_in(&dir).map_err(message)?;
    serde_json::to_writer(file.as_file_mut(), &asset).map_err(message)?;
    file.persist_noclobber(dir.join(format!("{}.json", asset.id)))
        .map_err(message)?;
    Ok(asset)
}

#[tauri::command]
fn delete_custom_asset(app: AppHandle, id: String) -> CommandResult<()> {
    let id = Uuid::parse_str(&id).map_err(message)?;
    match fs::remove_file(asset_dir(&app)?.join(format!("{id}.json"))) {
        Ok(()) => Ok(()),
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => Ok(()),
        Err(error) => Err(message(error)),
    }
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct TilePayload {
    row: u8,
    column: u8,
    data_base64: String,
}

#[tauri::command]
async fn write_tile_batch(
    app: AppHandle,
    dir: PathBuf,
    tiles: Vec<TilePayload>,
) -> CommandResult<usize> {
    if !app.fs_scope().is_allowed(&dir.join("sign_r1_c1.png")) || !dir.is_dir() {
        return Err("请选择切片导出目录。".into());
    }
    tauri::async_runtime::spawn_blocking(move || {
        if tiles.is_empty() || tiles.len() > 256 {
            return Err("切片数量超出范围。".into());
        }
        let mut destinations = HashSet::new();
        let mut staged = Vec::with_capacity(tiles.len());
        for tile in tiles {
            if !(1..=16).contains(&tile.row)
                || !(1..=16).contains(&tile.column)
                || tile.data_base64.len() > 2_000_000
            {
                return Err("切片坐标或文件大小无效。".into());
            }
            let path = dir.join(format!("sign_r{}_c{}.png", tile.row, tile.column));
            if !app.fs_scope().is_allowed(&path)
                || !destinations.insert(path.clone())
                || path.exists()
            {
                return Err(format!("无法写入切片：{}", path.display()));
            }
            let data = STANDARD.decode(tile.data_base64).map_err(message)?;
            if !data.starts_with(PNG_SIGNATURE) {
                return Err("切片不是有效的 PNG。".into());
            }
            let mut file = tempfile::NamedTempFile::new_in(&dir).map_err(message)?;
            file.write_all(&data).map_err(message)?;
            staged.push((file, path));
        }
        let mut written = Vec::with_capacity(staged.len());
        for (file, path) in staged {
            match file.persist_noclobber(&path) {
                Ok(_) => written.push(path),
                Err(error) => {
                    for path in written {
                        let _ = fs::remove_file(path);
                    }
                    return Err(message(error));
                }
            }
        }
        Ok(written.len())
    })
    .await
    .map_err(message)?
}

#[derive(Default)]
struct LaunchFiles(Mutex<Vec<PathBuf>>);

fn is_sign_file(path: &Path) -> bool {
    path.is_file()
        && path
            .extension()
            .is_some_and(|ext| ext.eq_ignore_ascii_case("sign"))
}

#[tauri::command]
async fn write_sign_file(app: AppHandle, path: PathBuf, content: String) -> CommandResult<()> {
    if !path
        .extension()
        .is_some_and(|ext| ext.eq_ignore_ascii_case("sign"))
        || !app.fs_scope().is_allowed(&path)
    {
        return Err("请选择有效的 .sign 保存路径。".into());
    }
    tauri::async_runtime::spawn_blocking(move || {
        let parent = path
            .parent()
            .ok_or_else(|| "保存路径缺少父目录。".to_string())?;
        let mut file = tempfile::NamedTempFile::new_in(parent).map_err(message)?;
        file.write_all(content.as_bytes()).map_err(message)?;
        file.as_file().sync_all().map_err(message)?;
        file.persist(path).map_err(message)?;
        Ok(())
    })
    .await
    .map_err(message)?
}

#[tauri::command]
fn take_launch_files(files: State<'_, LaunchFiles>) -> CommandResult<Vec<PathBuf>> {
    Ok(std::mem::take(&mut *files.0.lock().map_err(message)?))
}

#[tauri::command]
fn get_windows_accent_color() -> Option<String> {
    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        use std::process::Command;
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        let output = Command::new("reg")
            .args([
                "query",
                r"HKCU\Software\Microsoft\Windows\DWM",
                "/v",
                "AccentColor",
            ])
            .creation_flags(CREATE_NO_WINDOW)
            .output()
            .ok()?;
        if !output.status.success() {
            return None;
        }
        let stdout = String::from_utf8_lossy(&output.stdout);
        for token in stdout.split_whitespace() {
            if let Some(hex_str) = token.strip_prefix("0x").or_else(|| token.strip_prefix("0X")) {
                if let Ok(abgr) = u32::from_str_radix(hex_str, 16) {
                    let r = abgr & 0xff;
                    let g = (abgr >> 8) & 0xff;
                    let b = (abgr >> 16) & 0xff;
                    return Some(format!("#{r:02X}{g:02X}{b:02X}"));
                }
            }
        }
        None
    }
    #[cfg(not(target_os = "windows"))]
    {
        None
    }
}

pub fn run() {
    tauri::Builder::default()
        .manage(LaunchFiles::default())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_clipboard_manager::init())
        .setup(|app| {
            let files = app.state::<LaunchFiles>();
            let mut pending = files
                .0
                .lock()
                .map_err(|_| std::io::Error::other("launch files lock poisoned"))?;
            for path in std::env::args_os().skip(1).map(PathBuf::from) {
                if is_sign_file(&path) {
                    app.fs_scope().allow_file(&path)?;
                    pending.push(path);
                }
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            list_system_fonts,
            list_custom_assets,
            import_custom_asset,
            delete_custom_asset,
            write_tile_batch,
            take_launch_files,
            write_sign_file,
            get_windows_accent_color
        ])
        .run(tauri::generate_context!())
        .expect("failed to run Sign Generation");
}
