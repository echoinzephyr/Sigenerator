import { isTauri } from '@tauri-apps/api/core'
import { getCurrentWindow } from '@tauri-apps/api/window'
import {
  Blocks, ChevronsLeft, ChevronsRight, Download, FolderOpen, Home,
  LayoutGrid, Maximize2, Minimize2, Minus, Plus, Redo2, Save, Settings, Signpost, Sparkles, Undo2, X,
} from 'lucide-react'
import { useEffect, useState, type MouseEvent } from 'react'
import type { DesignerKind } from '../../studio/types/studio'
import type { WorkspaceView } from '../../store/workspaceStore'

export interface UnifiedTabItem {
  key: string
  kind: DesignerKind
  name: string
  dirty: boolean
  canUndo: boolean
  canRedo: boolean
  canvasMode?: 'normal' | 'minecraft'
  renderTheme?: 'modern' | 'minecraft'
}

const designerTag: Record<DesignerKind, { label: string; color: string }> = {
  mainsign: { label: '导向', color: '#3b82f6' },
  wall: { label: '墙面', color: '#10b981' },
  stasign: { label: '站牌', color: '#f59e0b' },
  gbsign: { label: '国标', color: '#4eb385' },
  freeboard: { label: '自由', color: '#8b5cf6' },
}

interface TitleBarProps {
  view: WorkspaceView
  tabs: UnifiedTabItem[]
  activeTab?: UnifiedTabItem
  sidebarCollapsed: boolean
  onToggleSidebar: () => void
  onShow: (view: WorkspaceView) => void
  onOpen: () => void
  onCreate: () => void
  onActivateTab: (key: string) => void
  onCloseTab: (key: string) => void
  onToggleCanvasMode: () => void
  onToggleRenderTheme: () => void
  onUndo: () => void
  onRedo: () => void
  onSave: () => void
  onExport: () => void
  onOpenSettings: () => void
}

function WindowControls() {
  const [maximized, setMaximized] = useState(false)
  const desktop = isTauri()

  useEffect(() => {
    if (!desktop) return
    const appWindow = getCurrentWindow()
    let active = true
    void appWindow.isMaximized().then((value) => { if (active) setMaximized(value) }).catch(() => {})
    const unlisten = appWindow.onResized(() => {
      void appWindow.isMaximized().then((value) => { if (active) setMaximized(value) }).catch(() => {})
    })
    return () => {
      active = false
      void unlisten.then((fn) => fn()).catch(() => {})
    }
  }, [desktop])

  if (!desktop) return null
  const appWindow = getCurrentWindow()

  return <div className="window-controls" role="group" aria-label="窗口控制">
    <button className="win-btn" title="最小化" aria-label="最小化" onClick={() => void appWindow.minimize()}>
      <Minus size={14} strokeWidth={1.75} />
    </button>
    <button className="win-btn" title={maximized ? '还原窗口' : '最大化'} aria-label={maximized ? '还原窗口' : '最大化'}
      onClick={() => void appWindow.toggleMaximize()}>
      {maximized ? <Minimize2 size={13} strokeWidth={1.75} /> : <Maximize2 size={13} strokeWidth={1.75} />}
    </button>
    <button className="win-btn close" title="关闭" aria-label="关闭窗口" onClick={() => void appWindow.close()}>
      <X size={15} strokeWidth={1.75} />
    </button>
  </div>
}

export function TitleBar({
  view, tabs, activeTab: tab, sidebarCollapsed, onToggleSidebar, onShow, onOpen, onCreate,
  onActivateTab, onCloseTab, onToggleCanvasMode, onToggleRenderTheme, onUndo, onRedo, onSave, onExport, onOpenSettings,
}: TitleBarProps) {
  const desktop = isTauri()

  function handleDragMouseDown(event: MouseEvent<HTMLElement>) {
    if (!desktop || event.button !== 0) return
    const target = event.target as HTMLElement
    if (target.closest('button, input, select, a, [data-no-drag]')) return
    if (event.detail === 2) {
      void getCurrentWindow().toggleMaximize()
    } else {
      void getCurrentWindow().startDragging()
    }
  }

  return <header className="titlebar" data-tauri-drag-region onMouseDown={handleDragMouseDown}>
    <div className={'titlebar-brand-slot ' + (view !== 'editor' && !sidebarCollapsed ? 'wide' : '')}>
      <button className="brand-btn" title="工作室首页" onClick={() => onShow('home')}>
        <span className="brand-mark"><Signpost size={16} /></span>
        <span className="brand-title">Sign Studio</span>
      </button>
      {view !== 'editor' && <button className="sidebar-collapse-btn" title={sidebarCollapsed ? '展开侧栏' : '收起侧栏'}
        aria-label={sidebarCollapsed ? '展开侧栏' : '收起侧栏'} onClick={onToggleSidebar}>
        {sidebarCollapsed ? <ChevronsRight size={15} /> : <ChevronsLeft size={15} />}
      </button>}
    </div>

    <div className="titlebar-main" data-tauri-drag-region>
      <div className="pill-group" role="navigation" aria-label="主导航">
        <button className={view === 'home' ? 'active' : ''} title="工作室首页" aria-label="工作室首页" onClick={() => onShow('home')}>
          <Home size={14} />{view !== 'editor' && <span>首页</span>}
        </button>
        <button className={view === 'templates' ? 'active' : ''} title="模板库" aria-label="模板库" onClick={() => onShow('templates')}>
          <LayoutGrid size={14} />{view !== 'editor' && <span>模板库</span>}
        </button>
        <button title="打开项目 (Ctrl+O)" aria-label="打开项目" onClick={onOpen}>
          <FolderOpen size={14} />
        </button>
      </div>

      <div className="doc-tab-strip" aria-label="已打开项目" data-tauri-drag-region>
        {tabs.map((item) => {
          const active = view === 'editor' && tab?.key === item.key
          const badge = designerTag[item.kind]
          return <div key={item.key} className={'doc-tab ' + (active ? 'active' : '')} data-no-drag>
            <button className="doc-tab-trigger" title={item.name} onClick={() => onActivateTab(item.key)}>
              <span className="tab-designer-pill" style={{ background: badge.color + '26', color: badge.color, borderColor: badge.color + '55' }}>
                {badge.label}
              </span>
              <span>{item.name}</span>
              {item.dirty && <i className="dirty-dot" aria-label="未保存" />}
            </button>
            <button className="doc-tab-close" title="关闭标签" aria-label={'关闭 ' + item.name}
              onClick={() => onCloseTab(item.key)}><X size={12} /></button>
          </div>
        })}
        <button className="new-tab-btn" title="新建导向标志 (Ctrl+N)" aria-label="新建项目" onClick={onCreate}>
          <Plus size={15} />
        </button>
      </div>

      {view === 'editor' && tab && <div className="titlebar-actions">
        {tab.kind === 'freeboard' && <div className="pill-group" role="group" aria-label="画布与渲染风格">
          <button className={tab.canvasMode === 'minecraft' ? 'active-teal' : ''} onClick={onToggleCanvasMode}
            title="切换像素 / 方块画布 (Ctrl+M)" aria-label="切换画布模式">
            <Blocks size={13} /><span className="mono">{tab.canvasMode === 'minecraft' ? '方块' : '像素'}</span>
          </button>
          <button className={tab.renderTheme === 'minecraft' ? 'active-teal' : ''} onClick={onToggleRenderTheme}
            title="切换现代矢量 / MC 像素渲染风格" aria-label="切换渲染风格">
            <Sparkles size={13} /><span className="mono">{tab.renderTheme === 'minecraft' ? 'MC风' : '矢量'}</span>
          </button>
        </div>}

        <div className="pill-group" role="group" aria-label="撤销重做">
          <button aria-label="撤销" title="撤销 (Ctrl+Z)" disabled={!tab.canUndo} onClick={onUndo}><Undo2 size={14} /></button>
          <button aria-label="重做" title="重做 (Ctrl+Shift+Z)" disabled={!tab.canRedo} onClick={onRedo}><Redo2 size={14} /></button>
        </div>

        <div className="pill-group">
          <button aria-label="保存项目" title="保存项目 (Ctrl+S)" onClick={onSave}>
            <Save size={14} /><span>保存</span>
          </button>
          <button className="primary-pill" title="导出 (Ctrl+E)" onClick={onExport}>
            <Download size={14} /><span>导出</span>
          </button>
        </div>
      </div>}

      <div className="pill-group">
        <button aria-label="偏好设置" title="偏好设置 (Ctrl+,)" onClick={onOpenSettings}>
          <Settings size={14} />
        </button>
      </div>

      <WindowControls />
    </div>
  </header>
}
