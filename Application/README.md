# Sign Generation v2

Sign Generation 是基于 Tauri 2 和 React 的桌面导视牌编辑器。原 Flutter 工程位于 `../_legacy_flutter/`，原贴图复制到了 `public/textures/`。

## 启动

Windows 本机需要 Node.js、Rust 1.91 或更高版本、MSVC C++ 构建工具和 WebView2。可在本目录运行以下命令。

```powershell
npm ci
npm run tauri -- dev
```

运行 `npm run dev` 可以在浏览器中使用编辑器。系统字体扫描、原生文件对话框和批量方块切片在桌面端提供。

## 文件与导出

- `.sign` v2 保存模板参数、自由图层和内嵌素材。旧版 Flutter `.sign` 可导入并另存为 v2。
- PNG 和 SVG 使用编辑器同一棵 SVG 场景树。PDF 以矢量图形和可选择的文字为主，非 ASCII 文本使用随应用提供的 Noto Sans SC 字体。PNG 素材和方块贴图在导出中仍为位图。
- Minecraft 模式可以通过画板四边增减方块。切片以 `sign_r{行}_c{列}.png` 命名，从 1 开始。

模板和通用象形符号用于编辑与设计。道路和轨交模板的标准条文尺寸、品牌规范和 ISO/JIS/GB 象形符号仍需逐项校核。

## 验证

```powershell
npm run typecheck
npm test
npm run build
cargo check --locked --manifest-path src-tauri/Cargo.toml
```

Mishang Urban Construction 原版图案来自本项目内的 `PatternSpecialDrawable.java`。其许可和随应用分发的字体、图符许可见 `public/`。
