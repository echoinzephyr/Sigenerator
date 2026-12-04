import { isTauri } from '@tauri-apps/api/core'
import {
  Check, Download, HardDrive, Info, Monitor, Palette, Pipette,
  RotateCcw, Search, Settings, SlidersHorizontal, Trash2, Type, Upload, X, ZoomIn,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { fontFamily, type SystemFontInfo } from '../../assets/fonts'
import { download } from '../../renderer/exportEngine'
import {
  accentPresets, computeAccentTokens, normalizeHex, signFontTargetLabels, surfaceThemes,
  uiFontPresets, useSettings,
  type CanvasGridStyle, type DefaultExportFormat, type SignFontTarget, type SurfaceThemeId, type UiScale,
} from '../../store/settingsStore'
import type { DesignerKind } from '../../studio/types/studio'

type SettingsSectionId = 'appearance' | 'typography' | 'canvas' | 'export' | 'storage' | 'about'

const navItems: { id: SettingsSectionId; label: string; desc: string; Icon: typeof Palette; keywords: string }[] = [
  { id: 'appearance', label: '外观与主题', desc: '工作区底色、动态强调色、界面字体与全局缩放', Icon: Palette, keywords: '外观 主题 底色 石墨灰 影棚 深蓝 纯黑 强调色 颜色 琥珀 字体 缩放 windows' },
  { id: 'typography', label: '字体与排版', desc: '全局制牌字体预览与各导视体系独立字体覆盖', Icon: Type, keywords: '字体 排版 思源黑体 微软雅黑 国标 上海 港铁 jr 北京 预览' },
  { id: 'canvas', label: '画布与交互', desc: '新建默认设计器、分组辅助线、网格底纹与对齐吸附', Icon: SlidersHorizontal, keywords: '画布 交互 网格 点阵 吸附 分组 新建 设计器' },
  { id: 'export', label: '默认导出', desc: 'PNG 倍率、透明底板、SVG 与 PDF 页面默认参数', Icon: Download, keywords: '导出 png svg pdf 倍率 透明 边距 a4' },
  { id: 'storage', label: '缓存与存储', desc: '本地最近项目记录、自定义素材统计与配置备份', Icon: HardDrive, keywords: '缓存 存储 最近项目 素材 清空 备份 导入 导出 json' },
  { id: 'about', label: '配置与关于', desc: '版本信息、内置开源字体许可与键盘快捷键速查', Icon: Info, keywords: '关于 版本 字体 许可 快捷键 帮助' },
]

const shortcutList: [string, string][] = [
  ['偏好设置', 'Ctrl + ,'],
  ['新建默认项目', 'Ctrl + N'],
  ['打开 .sign 文件', 'Ctrl + O'],
  ['保存 / 另存为', 'Ctrl + (Shift) + S'],
  ['撤销 / 重做', 'Ctrl + Z / Y'],
  ['打开导出窗口', 'Ctrl + E'],
  ['切换像素/方块', 'Ctrl + M'],
  ['画布平移 / 缩放', '拖拽背景 / 滚轮'],
]

const scaleOptions: UiScale[] = [90, 100, 110, 115, 125]

interface SettingsModalProps {
  fonts: SystemFontInfo[]
  recentCount: number
  assetCount: number
  onClearRecent: () => Promise<void>
  onClose: () => void
  notify: (msg: string) => void
}

function ToggleSwitch({ checked, onChange, label }: { checked: boolean; onChange: (val: boolean) => void; label: string }) {
  return <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    className={'pref-switch ' + (checked ? 'on' : '')}
    onClick={() => onChange(!checked)}
  >
    <span className="pref-switch-thumb" />
  </button>
}

export function SettingsModal({ fonts, recentCount, assetCount, onClearRecent, onClose, notify }: SettingsModalProps) {
  const settings = useSettings((s) => s.settings)
  const update = useSettings((s) => s.update)
  const setSignFontOverride = useSettings((s) => s.setSignFontOverride)
  const reset = useSettings((s) => s.reset)
  const importJson = useSettings((s) => s.importJson)
  const syncWindowsAccent = useSettings((s) => s.syncWindowsAccent)

  const [section, setSection] = useState<SettingsSectionId>('appearance')
  const [search, setSearch] = useState('')
  const [hexDraft, setHexDraft] = useState(settings.accent)
  const [confirmReset, setConfirmReset] = useState(false)
  const [previewTarget, setPreviewTarget] = useState<SignFontTarget>('shanghai-metro')
  const importInputRef = useRef<HTMLInputElement>(null)
  const desktop = isTauri()

  useEffect(() => { setHexDraft(settings.accent) }, [settings.accent])

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') { e.preventDefault(); onClose() }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const chineseSystemFonts = useMemo(() => {
    const presetNames = new Set(['Noto Sans SC', 'HarmonyOS Sans SC', 'MiSans', 'PingFang SC', 'Microsoft YaHei', 'Microsoft YaHei UI'])
    return fonts.filter((f) => f.chinese && !presetNames.has(f.family)).slice(0, 60)
  }, [fonts])

  const matchedSections = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return navItems
    return navItems.filter((item) =>
      item.label.toLowerCase().includes(q)
      || item.desc.toLowerCase().includes(q)
      || item.keywords.includes(q))
  }, [search])

  const activeNav = navItems.find((item) => item.id === section) ?? navItems[0]
  const accentTokens = computeAccentTokens(settings.accent)

  function commitHex(raw: string) {
    const valid = normalizeHex(raw)
    if (valid) {
      update({ accent: valid, followWindowsAccent: false })
      setHexDraft(valid)
    } else {
      setHexDraft(settings.accent)
    }
  }

  async function handleFollowWindows() {
    if (settings.followWindowsAccent) {
      update({ followWindowsAccent: false })
      return
    }
    const ok = await syncWindowsAccent()
    if (ok) notify('已同步 Windows 系统主题色')
    else notify(desktop ? '未能读取系统主题色，请手动选择强调色' : '跟随 Windows 主题色仅在桌面端生效')
  }

  function handleExportSettings() {
    const blob = new Blob([JSON.stringify(settings, null, 2) + '\n'], { type: 'application/json' })
    download(blob, 'sign-studio-settings.json')
    notify('已导出偏好设置 JSON')
  }

  function handleImportSettings(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        importJson(String(reader.result ?? ''))
        notify('已导入并应用偏好设置')
      } catch {
        notify('设置文件格式无效，未更改当前配置')
      }
    }
    reader.readAsText(file)
  }

  const previewInfo = signFontTargetLabels[previewTarget]
  const previewStd = previewTarget === 'beijing' ? 'shanghai-metro' : previewTarget
  const previewFont = fontFamily('', previewStd, 'modern', previewTarget)

  return <div className="pref-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="偏好设置">
    <div className="pref-shell" onClick={(e) => e.stopPropagation()}>
      {/* ── 左侧深色导航栏 ── */}
      <aside className="pref-nav">
        <div className="pref-nav-title">
          <Settings size={15} className="pref-accent-icon" />
          <span>偏好设置</span>
        </div>

        <label className="pref-search">
          <Search size={13} />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              const q = e.target.value.trim().toLowerCase()
              if (q) {
                const hit = navItems.find((i) => i.label.toLowerCase().includes(q) || i.keywords.includes(q))
                if (hit) setSection(hit.id)
              }
            }}
            placeholder="搜索设置、字体、导出…"
          />
          {search && <button type="button" aria-label="清除搜索" onClick={() => setSearch('')}><X size={12} /></button>}
        </label>

        <nav className="pref-nav-list" aria-label="设置分类">
          {matchedSections.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              className={'pref-nav-item ' + (section === id ? 'active' : '')}
              onClick={() => setSection(id)}
            >
              <Icon size={15} />
              <span>{label}</span>
            </button>
          ))}
          {matchedSections.length === 0 && <p className="pref-nav-empty">无匹配设置项</p>}
        </nav>

        <div className="pref-nav-footer">
          {confirmReset ? <div className="pref-reset-confirm">
            <span>确认恢复默认？</span>
            <div>
              <button type="button" className="pref-btn-xs" onClick={() => setConfirmReset(false)}>取消</button>
              <button type="button" className="pref-btn-xs danger" onClick={() => {
                reset()
                setConfirmReset(false)
                notify('已恢复默认偏好设置')
              }}>确定</button>
            </div>
          </div> : <button type="button" className="pref-reset-btn" onClick={() => setConfirmReset(true)}>
            <RotateCcw size={13} /> 恢复默认设置
          </button>}
        </div>
      </aside>

      {/* ── 右侧内容面板 ── */}
      <section className="pref-content">
        <header className="pref-header">
          <div className="pref-header-left">
            <span className="pref-header-badge">
              <activeNav.Icon size={17} />
            </span>
            <div>
              <h2>{activeNav.label}</h2>
              <p>{activeNav.desc}</p>
            </div>
          </div>
          <button type="button" className="pref-close-btn" aria-label="关闭设置" onClick={onClose}>
            <X size={16} />
          </button>
        </header>

        <div className="pref-scroll">
          {/* ══════════════ 1. 外观与主题 ══════════════ */}
          {section === 'appearance' && <>
            <div className="pref-card">
              <div className="pref-card-head">
                <span className="pref-card-icon"><Monitor size={15} /></span>
                <div>
                  <h3>显示与工作区底色</h3>
                  <p>调整工作区底色深度、文字字体与全局缩放比例</p>
                </div>
              </div>

              <div className="pref-surface-grid">
                {(Object.keys(surfaceThemes) as SurfaceThemeId[]).map((id) => {
                  const item = surfaceThemes[id]
                  const active = settings.surface === id
                  return <button
                    key={id}
                    type="button"
                    className={'pref-surface-card ' + (active ? 'active' : '')}
                    onClick={() => update({ surface: id })}
                  >
                    <span className="pref-surface-swatch" style={{ background: item.swatch }}>
                      {active && <Check size={12} strokeWidth={2.8} />}
                    </span>
                    <span className="pref-surface-meta">
                      <strong>{item.name}</strong>
                      <span>{item.desc}</span>
                    </span>
                  </button>
                })}
              </div>

              <div className="pref-divider" />

              <div className="pref-row">
                <div className="pref-row-info">
                  <span className="pref-row-icon"><Type size={14} /></span>
                  <div>
                    <strong>界面字体</strong>
                    <span>优先使用内置思源黑体或本机已安装的现代无衬线字体</span>
                  </div>
                </div>
                <select
                  className="pref-select"
                  value={settings.uiFont}
                  onChange={(e) => update({ uiFont: e.target.value })}
                >
                  <optgroup label="推荐无衬线字体">
                    {uiFontPresets.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </optgroup>
                  {chineseSystemFonts.length > 0 && <optgroup label="本机已安装中文字体">
                    {chineseSystemFonts.map((f) => <option key={f.family} value={f.family}>{f.family}</option>)}
                  </optgroup>}
                </select>
              </div>

              <div className="pref-divider" />

              <div className="pref-row">
                <div className="pref-row-info">
                  <span className="pref-row-icon"><ZoomIn size={14} /></span>
                  <div>
                    <strong>界面缩放</strong>
                    <span>等比缩放文字和图标，支持小屏笔记本 90% 紧凑显示</span>
                  </div>
                </div>
                <div className="pref-seg">
                  {scaleOptions.map((val) => (
                    <button
                      key={val}
                      type="button"
                      className={settings.uiScale === val ? 'active' : ''}
                      onClick={() => update({ uiScale: val })}
                    >
                      {val}%
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="pref-card">
              <div className="pref-card-head between">
                <div className="pref-card-head-left">
                  <span className="pref-card-icon"><Palette size={15} /></span>
                  <div>
                    <h3>动态强调色</h3>
                    <p>预设色板、自由取色与 Windows 系统主题色同步</p>
                  </div>
                </div>
                <div className="pref-accent-toolbar">
                  <span className="pref-hex-chip mono">
                    <i style={{ background: settings.accent }} />
                    {settings.accent}
                  </span>
                  <button
                    type="button"
                    className={'pref-win-pill ' + (settings.followWindowsAccent ? 'active' : '')}
                    onClick={() => void handleFollowWindows()}
                    title="读取 Windows 系统 DWM 主题色"
                  >
                    <Monitor size={12} />
                    <span>跟随 Windows</span>
                    <i className={'pref-win-dot ' + (settings.followWindowsAccent ? 'on' : '')} />
                  </button>
                </div>
              </div>

              <div className="pref-accent-grid">
                {accentPresets.map((preset) => {
                  const active = settings.accent.toUpperCase() === preset.hex.toUpperCase()
                  const checkInk = computeAccentTokens(preset.hex).ink
                  return <button
                    key={preset.id}
                    type="button"
                    className={'pref-accent-card ' + (active ? 'active' : '')}
                    onClick={() => update({ accent: preset.hex, followWindowsAccent: false })}
                  >
                    <span className="pref-accent-dot" style={{ background: preset.hex, color: checkInk }}>
                      {active && <Check size={12} strokeWidth={3} />}
                    </span>
                    <span className="pref-accent-meta">
                      <strong>{preset.name}</strong>
                      <span>{preset.desc}</span>
                    </span>
                  </button>
                })}
              </div>

              <div className="pref-custom-color">
                <div className="pref-row-info">
                  <label className="pref-picker-well" style={{ background: settings.accent, color: accentTokens.ink }} title="点击取色">
                    <Pipette size={14} />
                    <input
                      type="color"
                      value={settings.accent}
                      onChange={(e) => update({ accent: e.target.value.toUpperCase(), followWindowsAccent: false })}
                    />
                  </label>
                  <div>
                    <strong>自定义颜色</strong>
                    <span>点击色块取色或直接输入 HEX，自动生成明暗色阶与高对比前景色</span>
                  </div>
                </div>
                <input
                  className="pref-hex-input mono"
                  value={hexDraft}
                  maxLength={7}
                  onChange={(e) => setHexDraft(e.target.value)}
                  onBlur={() => commitHex(hexDraft)}
                  onKeyDown={(e) => { if (e.key === 'Enter') commitHex(hexDraft) }}
                />
              </div>
            </div>
          </>}

          {/* ══════════════ 2. 字体与排版 ══════════════ */}
          {section === 'typography' && <>
            <p className="muted">港铁站名优先使用本机安装的专有字体 MTR Song，缺省时使用 Noto Serif TC 或宋体。拉丁文字优先使用 Myriad Pro，其次为 Helvetica 和 Arial。</p>
            <div className="pref-card">
              <div className="pref-card-head between">
                <div className="pref-card-head-left">
                  <span className="pref-card-icon"><Type size={15} /></span>
                  <div>
                    <h3>实时导视排版预览</h3>
                    <p>检验当前体系字体在中英混排与数字编号下的字重与可读性</p>
                  </div>
                </div>
                <select className="pref-select compact" value={previewTarget} onChange={(e) => setPreviewTarget(e.target.value as SignFontTarget)}>
                  {(Object.keys(signFontTargetLabels) as SignFontTarget[]).map((k) => (
                    <option key={k} value={k}>{signFontTargetLabels[k].name}</option>
                  ))}
                </select>
              </div>
              <div className="pref-font-preview" style={{ fontFamily: previewFont }}>
                <div className="pref-font-preview-cn">{previewInfo.sampleCn}</div>
                <div className="pref-font-preview-en">{previewInfo.sampleEn}</div>
                <div className="pref-font-preview-stack mono">当前字体栈：{previewFont}</div>
              </div>
            </div>

            <div className="pref-card">
              <div className="pref-card-head">
                <span className="pref-card-icon"><Type size={15} /></span>
                <div>
                  <h3>各导视体系首选字体</h3>
                  <p>留空时遵循对应城市或国标规范，优先使用内置思源黑体（Noto Sans SC）</p>
                </div>
              </div>
              {(Object.keys(signFontTargetLabels) as SignFontTarget[]).map((target, idx) => {
                const info = signFontTargetLabels[target]
                const val = settings.signFontOverrides[target] ?? ''
                return <div key={target}>
                  {idx > 0 && <div className="pref-divider" />}
                  <div className="pref-row">
                    <div className="pref-row-info">
                      <div>
                        <strong>{info.name}</strong>
                        <span>{val ? `已覆盖为：${val}` : '遵循体系规范默认（内置思源黑体）'}</span>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <select
                        className="pref-select"
                        value={val}
                        onChange={(e) => setSignFontOverride(target, e.target.value)}
                      >
                        <option value="">默认（体系规范 / 思源黑体）</option>
                        <option value="Noto Sans SC">思源黑体 (Noto Sans SC)</option>
                        <option value="HarmonyOS Sans SC">HarmonyOS Sans SC</option>
                        <option value="MiSans">MiSans</option>
                        <option value="PingFang SC">苹方 PingFang SC</option>
                        <option value="Sarasa Gothic SC">更纱黑体 Sarasa</option>
                        <option value="Microsoft YaHei">微软雅黑</option>
                        {chineseSystemFonts.length > 0 && <optgroup label="本机已安装中文字体">
                          {chineseSystemFonts.map((f) => <option key={f.family} value={f.family}>{f.family}</option>)}
                        </optgroup>}
                      </select>
                    </div>
                  </div>
                </div>
              })}
            </div>
          </>}

          {/* ══════════════ 3. 画布与交互 ══════════════ */}
          {section === 'canvas' && <>
            <div className="pref-card">
              <div className="pref-card-head">
                <span className="pref-card-icon"><SlidersHorizontal size={15} /></span>
                <div>
                  <h3>新建与默认行为</h3>
                  <p>配置快捷键新建项目及导向分组的默认显示状态</p>
                </div>
              </div>

              <div className="pref-row">
                <div className="pref-row-info">
                  <div>
                    <strong>默认新建设计器</strong>
                    <span>按 Ctrl + N 或点击顶栏 + 按钮时直接进入的设计器</span>
                  </div>
                </div>
                <div className="pref-seg">
                  {([
                    ['mainsign', '导向'],
                    ['wall', '墙面'],
                    ['stasign', '站牌'],
                    ['gbsign', '国标'],
                    ['freeboard', '自由'],
                  ] as [DesignerKind, string][]).map(([id, lbl]) => (
                    <button key={id} type="button" className={settings.defaultDesigner === id ? 'active' : ''}
                      onClick={() => update({ defaultDesigner: id })}>{lbl}</button>
                  ))}
                </div>
              </div>

              <div className="pref-divider" />

              <div className="pref-row">
                <div className="pref-row-info">
                  <div>
                    <strong>默认显示分组连接钮（+ / −）</strong>
                    <span>打开导向标志设计器时自动展开积木间的分组拆分控制</span>
                  </div>
                </div>
                <ToggleSwitch
                  checked={settings.showGroupDividersByDefault}
                  onChange={(v) => update({ showGroupDividersByDefault: v })}
                  label="默认显示分组连接钮"
                />
              </div>
            </div>

            <div className="pref-card">
              <div className="pref-card-head">
                <span className="pref-card-icon"><Monitor size={15} /></span>
                <div>
                  <h3>画布背景与对齐</h3>
                  <p>自定义编辑视口背景纹理与自由画布辅助吸附</p>
                </div>
              </div>

              <div className="pref-row">
                <div className="pref-row-info">
                  <div>
                    <strong>画布背景底纹</strong>
                    <span>在点阵、工程方格与纯净深色背景之间切换</span>
                  </div>
                </div>
                <div className="pref-seg">
                  {([
                    ['dots', '微点阵'],
                    ['grid', '方格线'],
                    ['none', '纯色'],
                  ] as [CanvasGridStyle, string][]).map(([id, lbl]) => (
                    <button key={id} type="button" className={settings.canvasGrid === id ? 'active' : ''}
                      onClick={() => update({ canvasGrid: id })}>{lbl}</button>
                  ))}
                </div>
              </div>

              <div className="pref-divider" />

              <div className="pref-row">
                <div className="pref-row-info">
                  <div>
                    <strong>自由画布默认开启吸附</strong>
                    <span>拖拽图层时自动对齐画板中心线与相邻图层边缘</span>
                  </div>
                </div>
                <ToggleSwitch
                  checked={settings.snapEnabledByDefault}
                  onChange={(v) => update({ snapEnabledByDefault: v })}
                  label="自由画布默认开启吸附"
                />
              </div>
            </div>
          </>}

          {/* ══════════════ 4. 默认导出 ══════════════ */}
          {section === 'export' && <>
            <div className="pref-card">
              <div className="pref-card-head">
                <span className="pref-card-icon"><Download size={15} /></span>
                <div>
                  <h3>图像与矢量默认参数</h3>
                  <p>打开导出窗口时自动预填的格式、倍率与背景设置</p>
                </div>
              </div>

              <div className="pref-row">
                <div className="pref-row-info">
                  <div>
                    <strong>默认导出格式</strong>
                    <span>打开导出弹窗时默认选中的文件类型</span>
                  </div>
                </div>
                <div className="pref-seg">
                  {(['png', 'svg', 'pdf'] as DefaultExportFormat[]).map((fmt) => (
                    <button key={fmt} type="button" className={settings.defaultExportFormat === fmt ? 'active' : ''}
                      onClick={() => update({ defaultExportFormat: fmt })}>{fmt.toUpperCase()}</button>
                  ))}
                </div>
              </div>

              <div className="pref-divider" />

              <div className="pref-row">
                <div className="pref-row-info">
                  <div>
                    <strong>默认 PNG 分辨率倍率</strong>
                    <span>2× 兼顾清晰度与体积，4× 适合高清印刷与大幅面展示</span>
                  </div>
                </div>
                <div className="pref-seg">
                  {([1, 2, 4] as const).map((sc) => (
                    <button key={sc} type="button" className={settings.defaultPngScale === sc ? 'active' : ''}
                      onClick={() => update({ defaultPngScale: sc })}>{sc}×</button>
                  ))}
                </div>
              </div>

              <div className="pref-divider" />

              <div className="pref-row">
                <div className="pref-row-info">
                  <div>
                    <strong>默认导出透明底板</strong>
                    <span>针对导向 / 墙面 / 站牌自动移除最底层牌面背景色</span>
                  </div>
                </div>
                <ToggleSwitch
                  checked={settings.defaultTransparentBg}
                  onChange={(v) => update({ defaultTransparentBg: v })}
                  label="默认导出透明底板"
                />
              </div>
            </div>

            <div className="pref-card">
              <div className="pref-card-head">
                <span className="pref-card-icon"><Download size={15} /></span>
                <div>
                  <h3>PDF 印刷默认规格</h3>
                  <p>设定导出矢量 PDF 时的纸张匹配模式与留白边距</p>
                </div>
              </div>

              <div className="pref-row">
                <div className="pref-row-info">
                  <div>
                    <strong>页面规格</strong>
                    <span>按导视牌实际比例生成页面，或居中排入标准 A4</span>
                  </div>
                </div>
                <div className="pref-seg">
                  <button type="button" className={settings.defaultPdfPage === 'fit' ? 'active' : ''}
                    onClick={() => update({ defaultPdfPage: 'fit' })}>适应画板</button>
                  <button type="button" className={settings.defaultPdfPage === 'a4' ? 'active' : ''}
                    onClick={() => update({ defaultPdfPage: 'a4' })}>A4 纸张</button>
                </div>
              </div>

              <div className="pref-divider" />

              <div className="pref-row">
                <div className="pref-row-info">
                  <div>
                    <strong>默认边距（mm）</strong>
                    <span>范围 0 – 100 mm，设置为 0 时铺满出血</span>
                  </div>
                </div>
                <input
                  type="number"
                  className="pref-num-input mono"
                  min={0}
                  max={100}
                  value={settings.defaultPdfMargin}
                  onChange={(e) => {
                    const n = Math.max(0, Math.min(100, Number(e.target.value) || 0))
                    update({ defaultPdfMargin: n })
                  }}
                />
              </div>
            </div>
          </>}

          {/* ══════════════ 5. 缓存与存储 ══════════════ */}
          {section === 'storage' && <>
            <div className="pref-card">
              <div className="pref-card-head">
                <span className="pref-card-icon"><HardDrive size={15} /></span>
                <div>
                  <h3>本地数据与缓存</h3>
                  <p>所有项目、素材与偏好均保存在本机，完全离线运行</p>
                </div>
              </div>

              <div className="pref-row">
                <div className="pref-row-info">
                  <div>
                    <strong>最近打开项目记录</strong>
                    <span>当前记录 {recentCount} 条，清空仅移除首页列表，不删除磁盘上的 .sign 文件</span>
                  </div>
                </div>
                <button
                  type="button"
                  className="pref-action-btn danger"
                  disabled={recentCount === 0}
                  onClick={() => void onClearRecent()}
                >
                  <Trash2 size={13} /> 清空记录
                </button>
              </div>

              <div className="pref-divider" />

              <div className="pref-row">
                <div className="pref-row-info">
                  <div>
                    <strong>本地自定义素材库</strong>
                    <span>已导入 {assetCount} 个自定义 SVG / PNG 矢量与贴图素材</span>
                  </div>
                </div>
                <span className="mono muted">{assetCount} 项</span>
              </div>
            </div>

            <div className="pref-card">
              <div className="pref-card-head">
                <span className="pref-card-icon"><Upload size={15} /></span>
                <div>
                  <h3>偏好配置迁移</h3>
                  <p>导出或导入 JSON 格式偏好配置文件，方便跨设备复用主题与字体设定</p>
                </div>
              </div>
              <div className="pref-row">
                <div className="pref-row-info">
                  <div>
                    <strong>配置文件操作</strong>
                    <span>包含底色、强调色、字体、画布与导出默认参数</span>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input ref={importInputRef} type="file" accept=".json,application/json" hidden onChange={handleImportSettings} />
                  <button type="button" className="pref-action-btn" onClick={() => importInputRef.current?.click()}>
                    <Upload size={13} /> 导入 JSON
                  </button>
                  <button type="button" className="pref-action-btn" onClick={handleExportSettings}>
                    <Download size={13} /> 导出 JSON
                  </button>
                </div>
              </div>
            </div>
          </>}

          {/* ══════════════ 6. 配置与关于 ══════════════ */}
          {section === 'about' && <>
            <div className="pref-card">
              <div className="pref-card-head">
                <span className="pref-card-icon"><Info size={15} /></span>
                <div>
                  <h3>Sign Studio 3.0</h3>
                  <p>多体系轨交与国标道路导视桌面设计工作站</p>
                </div>
              </div>
              <div className="pref-about-rows">
                <div><span>应用版本</span><strong className="mono">v3.0.0</strong></div>
                <div><span>桌面内核</span><strong className="mono">Tauri 2 · React 19 · SVG 1.1</strong></div>
                <div><span>内置字体</span><strong>思源黑体 Noto Sans SC · Inter · JetBrains Mono · Fusion Pixel (OFL)</strong></div>
              </div>
            </div>

            <div className="pref-card">
              <div className="pref-card-head">
                <span className="pref-card-icon"><SlidersHorizontal size={15} /></span>
                <div>
                  <h3>常用键盘快捷键</h3>
                  <p>全局与画布操作速查</p>
                </div>
              </div>
              <div className="pref-shortcuts">
                {shortcutList.map(([label, key]) => (
                  <div key={label} className="pref-shortcut-item">
                    <span>{label}</span>
                    <kbd>{key}</kbd>
                  </div>
                ))}
              </div>
            </div>
          </>}
        </div>
      </section>
    </div>
  </div>
}
