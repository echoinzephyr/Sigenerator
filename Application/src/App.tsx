import { Keyboard, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { systemFonts, type SystemFontInfo } from './assets/fonts'
import { EditorCanvas } from './components/canvas/EditorCanvas'
import { HomeHub } from './components/hub/HomeHub'
import { TitleBar, type UnifiedTabItem } from './components/layout/TitleBar'
import { ExportModal, getStudioDimensions } from './components/modals/ExportModal'
import { SettingsModal } from './components/modals/SettingsModal'
import { LeftDrawer, LeftToolRail, type Drawer } from './components/panels/LeftDrawer'
import { RightInspector } from './components/panels/RightInspector'
import { createLayer } from './components/panels/layers'
import { serializeSvg, toSvg } from './renderer/exportEngine'
import { instantiateTemplate, type Template } from './standards/registry'
import { useAssets } from './store/assetStore'
import { applyAppearanceToDocument, useSettings } from './store/settingsStore'
import { activeTab, useWorkspace } from './store/workspaceStore'
import { GbSignEditor } from './studio/gbsign/GbSignEditor'
import { buildGbSignScene, getGbSignDimensions } from './studio/gbsign/gbLayout'
import { MainSignEditor } from './studio/mainsign/MainSignEditor'
import { instantiateMainSignPreset, mainSignPresets } from './studio/mainsign/presets'
import { StationSignEditor } from './studio/stasign/StationSignEditor'
import { activeStudioTab, useStudio } from './studio/store/studioStore'
import {
  createGbSign, createStationSign, createWallSign, isFreeboard, isGbSign, isMainSign, isStationSign, isWallSign,
  stationTemplateMeta, transitSystemNames, wallSpecMeta,
  type DesignerKind, type StudioDocument,
} from './studio/types/studio'
import { WallSignEditor } from './studio/wall/WallSignEditor'
import { createDocument, nodeBase, standardNames, type SceneNode } from './types/document'
import { confirmClose, getRecent, launchFiles, pickProject, readProject, rememberProject, writeProject, type ProjectFile, type RecentProject } from './utils/projectFiles'
import { clearLocal } from './utils/localLibrary'
import { boundsOf, clamp, type Point } from './utils/snapEngine'

const shortcutItems = [
  ['偏好设置', 'Ctrl + ,'],
  ['新建默认项目', 'Ctrl + N'], ['打开 .sign 项目', 'Ctrl + O'],
  ['保存项目', 'Ctrl + S'], ['另存为', 'Ctrl + Shift + S'],
  ['撤销 / 重做', 'Ctrl + Z / Y'], ['导出窗口', 'Ctrl + E'],
  ['切换像素/方块 (自由画布)', 'Ctrl + M'], ['全选图层 (自由画布)', 'Ctrl + A'],
  ['复制 / 粘贴 (自由画布)', 'Ctrl + C / V'], ['创建副本 (自由画布)', 'Ctrl + D'],
  ['编组 / 取消编组', 'Ctrl + (Shift) + G'], ['微调位置', '方向键 / Shift+方向键'],
  ['平移画布', 'Space + 拖拽 / 中键'], ['画布缩放', '鼠标滚轮'],
]

export default function App() {
  // Freeboard store (v2)
  const fbTabs = useWorkspace((state) => state.tabs)
  const fbActive = useWorkspace(activeTab)
  const stTabs = useStudio((state) => state.tabs)
  const stActive = useStudio(activeStudioTab)
  // User preferences
  const settings = useSettings((state) => state.settings)
  const assetsCount = useAssets((state) => state.assets.length)

  const [view, setView] = useState<'home' | 'templates' | 'editor'>('home')
  const [activeSource, setActiveSource] = useState<'studio' | 'freeboard'>('studio')
  const [tabOrder, setTabOrder] = useState<string[]>([])

  const [drawer, setDrawer] = useState<Drawer | undefined>('components')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [fonts, setFonts] = useState<SystemFontInfo[]>([])
  const [recent, setRecent] = useState<RecentProject[]>([])
  const [exporting, setExporting] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [showShortcuts, setShowShortcuts] = useState(false)
  const [message, setMessage] = useState('')
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const svg = useRef<SVGSVGElement>(null)
  const clipboard = useRef<SceneNode[]>([])
  const pendingSave = useRef(new Set<string>())
  const fbStore = useWorkspace.getState
  const stStore = useStudio.getState

  function notify(text: string) {
    clearTimeout(noticeTimer.current)
    setMessage(text)
    noticeTimer.current = setTimeout(() => setMessage(''), 4800)
  }
  const report = (error: unknown) => notify(error instanceof Error ? error.message : String(error))

  async function track(file: ProjectFile) {
    try {
      await rememberProject(file)
      setRecent(await getRecent())
    } catch (error) { report(error) }
  }

  function recordOrder(key: string) {
    setTabOrder((prev) => prev.includes(key) ? prev : [...prev, key])
  }

  function openDocument(doc: StudioDocument, file?: { path?: string }) {
    if (isFreeboard(doc)) {
      fbStore().open(doc, file)
      const key = fbStore().activeKey
      if (key) recordOrder(key)
      setActiveSource('freeboard')
      setView('editor')
    } else {
      stStore().openDoc(doc, file)
      const key = stStore().activeKey
      if (key) recordOrder(key)
      setActiveSource('studio')
      setView('editor')
    }
  }

  function openFile(file: ProjectFile) {
    openDocument(file.document, { path: file.path })
    void track(file)
  }

  function openDesigner(kind: DesignerKind) {
    if (kind === 'mainsign') openDocument(instantiateMainSignPreset(mainSignPresets[0]))
    else if (kind === 'wall') openDocument(createWallSign('新建墙面标志', 'shanghai'))
    else if (kind === 'stasign') openDocument(createStationSign('郭公庄 · 站名牌', 'bj-standard'))
    else if (kind === 'gbsign') openDocument(createGbSign())
    else openDocument(createDocument())
  }

  useEffect(() => {
    const initial = useSettings.getState().settings
    applyAppearanceToDocument(initial)
    if (initial.followWindowsAccent) void useSettings.getState().syncWindowsAccent()
    void getRecent().then(setRecent).catch(report)
    void systemFonts().then(setFonts).catch(report)
    void useAssets.getState().load().catch(report)
    void launchFiles().then((paths) => {
      for (const path of paths) void readProject(path).then(openFile).catch(report)
    }).catch(report)
    return () => clearTimeout(noticeTimer.current)
  }, [])

  // Build unified tab bar list preserving open order
  const unifiedTabs = useMemo<UnifiedTabItem[]>(() => {
    const map = new Map<string, UnifiedTabItem>()
    for (const t of stTabs) {
      const kind: DesignerKind = isFreeboard(t.document) ? 'freeboard' : t.document.designer
      map.set(t.key, {
        key: t.key, kind, name: t.document.name, dirty: t.document !== t.savedDocument,
        canUndo: t.past.length > 0, canRedo: t.future.length > 0,
      })
    }
    for (const t of fbTabs) {
      map.set(t.key, {
        key: t.key, kind: 'freeboard', name: t.document.name, dirty: t.document !== t.savedDocument,
        canUndo: t.past.length > 0, canRedo: t.future.length > 0,
        canvasMode: t.document.canvasMode, renderTheme: t.document.renderTheme,
      })
    }
    const ordered: UnifiedTabItem[] = []
    for (const k of tabOrder) {
      const item = map.get(k)
      if (item) { ordered.push(item); map.delete(k) }
    }
    for (const rest of map.values()) ordered.push(rest)
    return ordered
  }, [stTabs, fbTabs, tabOrder])

  const activeUnifiedKey = activeSource === 'studio' ? stActive?.key : fbActive?.key
  const activeUnifiedTab = unifiedTabs.find((t) => t.key === activeUnifiedKey)
  const activeDoc: StudioDocument | undefined = activeSource === 'studio' ? stActive?.document : fbActive?.document

  function activateUnifiedTab(key: string) {
    if (stTabs.some((t) => t.key === key)) {
      stStore().activate(key)
      setActiveSource('studio')
      setView('editor')
    } else if (fbTabs.some((t) => t.key === key)) {
      fbStore().activate(key)
      setActiveSource('freeboard')
      setView('editor')
    }
  }

  async function closeUnifiedTab(key: string) {
    try {
      const stItem = stStore().tabs.find((t) => t.key === key)
      const fbItem = fbStore().tabs.find((t) => t.key === key)
      const target = stItem ?? fbItem
      if (!target) return
      if (target.savedDocument !== target.document && !await confirmClose(target.document.name)) return

      const remaining = unifiedTabs.filter((t) => t.key !== key)
      if (stItem) stStore().close(key)
      if (fbItem) fbStore().close(key)
      setTabOrder((prev) => prev.filter((k) => k !== key))

      if (key === activeUnifiedKey) {
        const next = remaining.at(-1)
        if (!next) { setView('home'); return }
        activateUnifiedTab(next.key)
      }
    } catch (error) { report(error) }
  }

  async function save(as = false) {
    const isSt = activeSource === 'studio'
    const current = isSt ? activeStudioTab(stStore()) : activeTab(fbStore())
    if (!current || pendingSave.current.has(current.key)) return
    pendingSave.current.add(current.key)
    try {
      const file = await writeProject(current.document, as ? undefined : current.path)
      if (!file) return
      if (isSt) stStore().markSaved(current.key, current.document, file.path)
      else fbStore().markSaved(current.key, current.document as typeof fbStore extends () => infer S ? S extends { tabs: (infer T)[] } ? T extends { document: infer D } ? D : never : never : never, file.path)
      void track({ ...file, document: current.document })
      notify('项目已保存')
    } catch (error) { report(error) }
    finally { pendingSave.current.delete(current.key) }
  }

  async function open() {
    try {
      const file = await pickProject()
      if (file) openFile(file)
    } catch (error) { report(error) }
  }

  async function openRecent(file: RecentProject) {
    if (!file.path) { openFile(file); return }
    try { openFile(await readProject(file.path)) }
    catch {
      openDocument(file.document, {})
      notify('已打开上次保存的本地副本')
    }
  }

  async function convertToFreeboard(svgEl: SVGSVGElement | null) {
    if (!svgEl || !activeDoc) return
    try {
      const cleanSvg = await toSvg(svgEl)
      const dataUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(serializeSvg(cleanSvg))
      const dim = getStudioDimensions(activeDoc)
      const fb = createDocument(`${activeDoc.name} (自由精修)`)
      fb.width = dim.width
      fb.height = dim.height
      fb.boardStyle.color = 'transparent'
      fb.nodes = [{
        ...nodeBase(activeDoc.name, { x: 0, y: 0, width: dim.width, height: dim.height }),
        type: 'image',
        source: dataUrl,
      }]
      openDocument(fb)
      notify('已作为高清纯矢量底图转入自由画布，可叠加国标/设施图标或启用 MC 切片')
    } catch (err) { report(err) }
  }

  const openTemplate = (template: Template) => openDocument(instantiateTemplate(template))

  function add(spec: string, point?: Point) {
    const current = activeTab(fbStore())
    if (!current) return
    const node = createLayer(current.document, spec, point)
    if (node) fbStore().add([node])
  }

  function toggleCanvasMode() {
    fbStore().edit((draft) => {
      const minecraft = draft.canvasMode === 'normal'
      draft.canvasMode = minecraft ? 'minecraft' : 'normal'
      if (minecraft && draft.standard !== 'minecraft' && draft.blocksWidth === 3 && draft.blocksHeight === 1) {
        const ratio = draft.width / draft.height
        const shortSide = clamp(Math.ceil(Math.min(draft.width, draft.height) / draft.pixelsPerBlock), 1, 8)
        draft.blocksWidth = clamp(Math.round(shortSide * Math.max(1, ratio)), 1, 16)
        draft.blocksHeight = clamp(Math.round(shortSide * Math.max(1, 1 / ratio)), 1, 16)
      }
    })
  }

  function toggleRenderTheme() {
    fbStore().edit((draft) => {
      draft.renderTheme = draft.renderTheme === 'minecraft' ? 'modern' : 'minecraft'
    })
  }

  function duplicate(nodes: SceneNode[]) {
    const groups = new Map<string, string>()
    if (nodes.length) fbStore().add(nodes.map((node) => {
      let groupId: string | undefined
      if (node.groupId) {
        groupId = groups.get(node.groupId) ?? crypto.randomUUID()
        groups.set(node.groupId, groupId)
      }
      return { ...structuredClone(node), id: crypto.randomUUID(), locked: false, groupId, x: node.x + 12, y: node.y + 12 }
    }))
  }

  function handleUndo() {
    if (activeSource === 'studio') stStore().undo()
    else fbStore().undo()
  }

  function handleRedo() {
    if (activeSource === 'studio') stStore().redo()
    else fbStore().redo()
  }

  useEffect(() => {
    function shortcuts(event: KeyboardEvent) {
      if (event.defaultPrevented || exporting || showShortcuts || showSettings) return
      const element = event.target as HTMLElement | null
      const typing = element && (/^(INPUT|SELECT|TEXTAREA)$/.test(element.tagName) || element.isContentEditable)
      const command = event.ctrlKey || event.metaKey
      const key = event.key.toLowerCase()
      if (command && event.key === ',') { event.preventDefault(); setShowSettings(true); return }
      if (command && key === 'o') { event.preventDefault(); void open(); return }
      if (command && key === 's') { event.preventDefault(); void save(event.shiftKey); return }
      if (command && key === 'n') { event.preventDefault(); openDesigner(useSettings.getState().settings.defaultDesigner); return }
      if (typing || view !== 'editor') return

      if (command && key === 'z') { event.preventDefault(); event.shiftKey ? handleRedo() : handleUndo(); return }
      if (command && key === 'y') { event.preventDefault(); handleRedo(); return }
      if (command && key === 'e' && activeDoc) { event.preventDefault(); setExporting(true); return }

      if (activeSource !== 'freeboard') return
      const state = fbStore()
      const current = activeTab(state)
      if (!current) return
      const selected = current.document.nodes.filter((node) => current.selection.includes(node.id))
      const editable = selected.filter((node) => !node.locked)
      const ids = new Set(editable.map((node) => node.id))
      if (command) {
        if (key === 'm') toggleCanvasMode()
        else if (key === 'c') clipboard.current = selected.map((node) => structuredClone(node))
        else if (key === 'v') duplicate(clipboard.current)
        else if (key === 'd') duplicate(selected)
        else if (key === 'g' && editable.length) {
          const group = event.shiftKey ? undefined : crypto.randomUUID()
          state.edit((doc) => { for (const node of doc.nodes) if (ids.has(node.id)) node.groupId = group })
        } else if (key === 'a') state.select(current.document.nodes.filter((node) => node.visible).map((node) => node.id))
        else return
        event.preventDefault()
      } else if (event.key === 'Delete' && ids.size) {
        event.preventDefault()
        state.edit((doc) => { doc.nodes = doc.nodes.filter((node) => !ids.has(node.id)) })
      } else if (event.key === 'Escape') state.select([])
      else if (event.key.startsWith('Arrow') && ids.size) {
        event.preventDefault()
        const step = event.shiftKey ? 10 : 1
        state.edit((doc) => {
          for (const node of doc.nodes) if (ids.has(node.id)) {
            if (event.key === 'ArrowLeft') node.x -= step
            if (event.key === 'ArrowRight') node.x += step
            if (event.key === 'ArrowUp') node.y -= step
            if (event.key === 'ArrowDown') node.y += step
          }
        })
      }
    }
    window.addEventListener('keydown', shortcuts)
    return () => window.removeEventListener('keydown', shortcuts)
  }, [exporting, showShortcuts, showSettings, view, activeSource, activeDoc])

  const dimensions = activeDoc ? getStudioDimensions(activeDoc) : undefined
  const gbDimensions = activeDoc && isGbSign(activeDoc) ? getGbSignDimensions(activeDoc) : undefined
  const fbDoc = activeSource === 'freeboard' ? fbActive?.document : undefined
  const selectedNodes = fbDoc && fbActive ? fbDoc.nodes.filter((node) => fbActive.selection.includes(node.id)) : []
  const selectedBox = selectedNodes.length ? boundsOf(selectedNodes) : undefined

  const statusLabel = view !== 'editor' || !activeDoc
    ? 'Sign Studio 3.0 就绪'
    : isMainSign(activeDoc) ? `导向标志设计器 · ${transitSystemNames[activeDoc.system]}`
    : isWallSign(activeDoc) ? `墙面标志设计器 · ${wallSpecMeta[activeDoc.spec].label}`
    : isStationSign(activeDoc) ? `站名站牌设计器 · ${stationTemplateMeta[activeDoc.template].name}`
    : isGbSign(activeDoc) ? '国标道路标志设计器 · GB 5768.2-2022'
    : standardNames[activeDoc.standard]

  return <div className="desktop-shell">
    <TitleBar
      view={view}
      tabs={unifiedTabs}
      activeTab={activeUnifiedTab}
      sidebarCollapsed={sidebarCollapsed}
      onToggleSidebar={() => setSidebarCollapsed((prev) => !prev)}
      onShow={(nextView) => setView(nextView)}
      onOpen={() => void open()}
      onCreate={() => openDesigner(settings.defaultDesigner)}
      onActivateTab={activateUnifiedTab}
      onCloseTab={(key) => void closeUnifiedTab(key)}
      onToggleCanvasMode={toggleCanvasMode}
      onToggleRenderTheme={toggleRenderTheme}
      onUndo={handleUndo}
      onRedo={handleRedo}
      onSave={() => void save()}
      onExport={() => setExporting(true)}
      onOpenSettings={() => setShowSettings(true)}
    />

    {view === 'editor' && activeDoc ? (
      isMainSign(activeDoc) ? (
        <MainSignEditor
          key={'ms-' + activeUnifiedKey}
          doc={activeDoc}
          onChange={(m) => stStore().editMain(m)}
          onReplace={(next) => stStore().replaceActiveDoc(next)}
          onConvertToFreeboard={(el) => void convertToFreeboard(el)}
          notify={notify}
        />
      ) : isWallSign(activeDoc) ? (
        <WallSignEditor
          key={'wall-' + activeUnifiedKey}
          doc={activeDoc}
          onChange={(m) => stStore().editWall(m)}
          onReplace={(next) => stStore().replaceActiveDoc(next)}
          onConvertToFreeboard={(el) => void convertToFreeboard(el)}
          notify={notify}
        />
      ) : isStationSign(activeDoc) ? (
        <StationSignEditor
          key={'sta-' + activeUnifiedKey}
          doc={activeDoc}
          onChange={(m) => stStore().editStation(m)}
          onReplace={(next) => stStore().replaceActiveDoc(next)}
          onConvertToFreeboard={(el) => void convertToFreeboard(el)}
          notify={notify}
        />
      ) : isGbSign(activeDoc) ? (
        <GbSignEditor key={'gb-' + activeUnifiedKey} doc={activeDoc}
          onChange={(mutate) => stStore().editGb(mutate)}
          onConvertToFreeboard={(doc) => {
            const scene = buildGbSignScene(doc)
            openDocument({ ...scene, id: crypto.randomUUID(), name: doc.name + '（自由精修）' })
            notify('已转入自由画布，图层可编辑')
          }} />
      ) : fbActive && fbDoc ? (
        <main className="editor-workspace">
          <LeftToolRail drawer={drawer} setDrawer={setDrawer} add={add} />
          {drawer && <LeftDrawer key={drawer} drawer={drawer} doc={fbDoc} selection={fbActive.selection} close={() => setDrawer(undefined)}
            add={add} openTemplate={openTemplate} notify={notify} />}
          <EditorCanvas key={'canvas-' + fbActive.key} doc={fbDoc} selection={fbActive.selection} svgRef={svg} onDropNode={add} onDuplicate={duplicate} />
          <RightInspector key={'inspector-' + fbActive.key} doc={fbDoc} selection={fbActive.selection} fonts={fonts} notify={notify} />
        </main>
      ) : null
    ) : (
      <HomeHub
        view={view === 'templates' ? 'templates' : 'home'}
        collapsed={sidebarCollapsed}
        go={(v) => setView(v)}
        openDesigner={openDesigner}
        openStudioDoc={(d) => openDocument(d)}
        open={() => void open()}
        recent={recent}
        openRecent={(file) => void openRecent(file)}
        useTemplate={openTemplate}
        onOpenSettings={() => setShowSettings(true)}
      />
    )}

    <footer className="status-bar">
      <span><span className="status-dot" /> {statusLabel}</span>
      {view === 'editor' && gbDimensions && <span className="mono">{gbDimensions.widthMm} × {gbDimensions.heightMm} mm</span>}
      {view === 'editor' && dimensions && !gbDimensions && <span className="mono">{dimensions.width} × {dimensions.height} px
        {fbDoc && fbDoc.canvasMode === 'minecraft' ? ' · ' + fbDoc.blocksWidth + ' × ' + fbDoc.blocksHeight + ' blk' : ''}</span>}
      {view === 'editor' && fbDoc && <span className="mono">{fbDoc.nodes.length} 图层</span>}
      {view === 'editor' && selectedBox && <span className="mono" style={{ color: 'var(--blue)' }}>
        X:{Math.round(selectedBox.x)} Y:{Math.round(selectedBox.y)} · {Math.round(selectedBox.width)}×{Math.round(selectedBox.height)}
      </span>}
      <button className="status-bar-btn push" onClick={() => setShowShortcuts(true)}><Keyboard size={12} /> 快捷键</button>
      <span className="mono">v3.0.0</span>
    </footer>

    {message && <div className="toast" role="status"><span className="status-dot" />{message}
      <button title="关闭提示" aria-label="关闭提示" onClick={() => setMessage('')}><X size={14} /></button></div>}

    {exporting && activeDoc && <ExportModal doc={activeDoc} close={() => setExporting(false)} notify={notify} />}

    {showSettings && <SettingsModal
      fonts={fonts}
      recentCount={recent.length}
      assetCount={assetsCount}
      onClearRecent={async () => {
        await clearLocal('projects')
        setRecent([])
        notify('已清空最近打开项目记录')
      }}
      onClose={() => setShowSettings(false)}
      notify={notify}
    />}

    {showShortcuts && <dialog open className="export-dialog" style={{ position: 'fixed', inset: 0, width: 520 }}>
      <header className="dialog-header">
        <h2>快捷键速查</h2>
        <button aria-label="关闭快捷键窗口" onClick={() => setShowShortcuts(false)}><X size={16} /></button>
      </header>
      <div className="shortcuts-grid">
        {shortcutItems.map(([label, key]) => (
          <div key={label} className="shortcut-row"><span>{label}</span><kbd>{key}</kbd></div>
        ))}
      </div>
    </dialog>}
  </div>
}
