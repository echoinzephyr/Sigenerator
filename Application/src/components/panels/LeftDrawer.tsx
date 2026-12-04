import {
  ArrowUpRight, Copy, Eye, EyeOff, ImagePlus, Layers, LayoutGrid, Lock, Plus,
  Shapes, Square, Trash2, Type, X,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { PictogramGroups } from '../ui/PictogramGroups'
import { findPictograms, pictograms, pictogramTitle } from '../../assets/pictograms'
import { SignSvgRenderer } from '../../renderer/SignSvgRenderer'
import { patterns } from '../../standards/minecraft/patterns'
import { instantiateTemplate, templates, type Template } from '../../standards/registry'
import { assetSource, useAssets } from '../../store/assetStore'
import { useWorkspace } from '../../store/workspaceStore'
import { standardNames, textureLabels, textureNames, type SignDocument, type StandardId } from '../../types/document'

export type Drawer = 'templates' | 'components' | 'icons' | 'layers'
const tabs = [
  { id: 'templates', label: '模板库', icon: LayoutGrid },
  { id: 'components', label: '构件库', icon: Shapes },
  { id: 'icons', label: '象形符号与素材', icon: ImagePlus },
  { id: 'layers', label: '图层', icon: Layers },
] as const

const baseItems = [
  { id: 'text', label: '单行文本', chip: 'T', bg: '#2c3040', fg: '#96b8ff' },
  { id: 'text-bilingual', label: '中英双语文本', chip: '中/E', bg: '#2c3040', fg: '#96b8ff' },
  { id: 'text-ruby', label: '日文振假名站名', chip: '漢', bg: '#2c3040', fg: '#96b8ff' },
  { id: 'arrow', label: '标准方向箭头', chip: '→', bg: '#2c3040', fg: '#3fd89f' },
  { id: 'shape', label: '矩形 / 分隔线', chip: '▭', bg: '#2c3040', fg: '#c2c6d8' },
]

const standardItems = [
  { id: 'gb-expressway', label: '国标高速编号 G2', chip: 'G2', bg: '#006b44', fg: '#ffffff' },
  { id: 'gb-national', label: '国道编号 G104', chip: 'G', bg: '#c8102e', fg: '#ffffff' },
  { id: 'gb-provincial', label: '省道编号 S201', chip: 'S', bg: '#f5c400', fg: '#171717' },
  { id: 'gb-exit', label: '高速出口小牌', chip: '出', bg: '#006b44', fg: '#ffffff' },
  { id: 'gb-limit', label: '国标限速圆牌', chip: '80', bg: '#d6000f', fg: '#ffffff' },
  { id: 'badge', label: '上海地铁号线徽标', chip: '2', bg: '#97d700', fg: '#171717' },
  { id: 'sh-exit', label: '上海地铁黄底出口', chip: '1', bg: '#ffd100', fg: '#171717' },
  { id: 'metro-strip', label: '地铁屏蔽门进度条', chip: '━', bg: '#0094d8', fg: '#ffffff' },
  { id: 'mtr-exit', label: 'MTR 港铁出口牌', chip: 'A1', bg: '#ffd100', fg: '#171717' },
  { id: 'jr-code', label: 'JR 东日本站号框', chip: 'JY', bg: '#9acd32', fg: '#171717' },
  { id: 'jr-platform', label: 'JR 站台番线牌', chip: '1', bg: '#008c3c', fg: '#ffffff' },
  { id: 'jr-strip', label: 'JR 横贯站名色带', chip: 'JR', bg: '#008c3c', fg: '#ffffff' },
]

const standardOrder: Exclude<StandardId, 'custom'>[] = ['gb5768', 'shanghai-metro', 'mtr', 'jr', 'minecraft']

const drag = (event: React.DragEvent, spec: string) => {
  event.dataTransfer.effectAllowed = 'copy'
  event.dataTransfer.setData('application/x-sign-layer', spec)
}

export function LeftToolRail({ drawer, setDrawer, add }: { drawer?: Drawer; setDrawer: (drawer?: Drawer) => void; add: (id: string) => void }) {
  return <aside className="tool-rail">
    <button aria-label="添加文本图层" title="添加文本图层" onClick={() => add('text')}><Type /></button>
    {tabs.map(({ id, label, icon: Icon }) =>
      <button aria-label={label} title={label} key={id} className={drawer === id ? 'active' : ''}
        aria-pressed={drawer === id} onClick={() => setDrawer(drawer === id ? undefined : id)}><Icon /></button>)}
  </aside>
}

export const previews = new Map(templates.map((template) => [template.id, instantiateTemplate(template, true)]))

interface DrawerProps {
  drawer: Drawer
  doc: SignDocument
  selection: string[]
  close: () => void
  add: (id: string) => void
  openTemplate: (template: Template) => void
  notify: (message: string) => void
}

export function LeftDrawer({ drawer, doc, selection, close, add, openTemplate, notify }: DrawerProps) {
  const assets = useAssets((state) => state.assets)
  const store = useWorkspace.getState
  const file = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [tplQuery, setTplQuery] = useState('')
  const [tplStd, setTplStd] = useState<StandardId | ''>('')
  const [tplSub, setTplSub] = useState('')
  const [category, setCategory] = useState('')
  const [dragging, setDragging] = useState(false)
  const [reorder, setReorder] = useState<string>()
  const [renamingId, setRenamingId] = useState<string>()
  const [renameDraft, setRenameDraft] = useState('')
  const categories = [...new Set(pictograms.map((icon) => icon.category))]
  const icons = findPictograms(query).filter((icon) => !category || icon.category === category)
  const subCategories = tplStd
    ? [...new Set(templates.filter((t) => t.standard === tplStd).map((t) => t.category ?? '通用'))]
    : []

  async function importAssets(files: FileList) {
    for (const item of Array.from(files)) {
      try { await useAssets.getState().import(item) }
      catch (error) { notify(error instanceof Error ? error.message : String(error)) }
    }
  }

  function commitRename(id: string) {
    const trimmed = renameDraft.trim()
    if (trimmed) {
      store().edit((draft) => {
        const node = draft.nodes.find((item) => item.id === id)
        if (node) node.name = trimmed
      })
    }
    setRenamingId(undefined)
  }

  return <aside className="left-drawer">
    <header className="pane-header">
      <span>{tabs.find(({ id }) => id === drawer)?.label}</span>
      <button aria-label="关闭抽屉" onClick={close}><X size={15} /></button>
    </header>
    <div className="drawer-scroll">
      {drawer === 'templates' && <>
        <div className="library-controls">
          <input aria-label="搜索模板" placeholder={`搜索 ${templates.length} 套纯矢量可编辑模板…`} value={tplQuery}
            onChange={(event) => setTplQuery(event.target.value)} />
          <select aria-label="筛选导视体系" value={tplStd} onChange={(event) => { setTplStd(event.target.value as StandardId | ''); setTplSub('') }}>
            <option value="">全部体系 ({templates.length})</option>
            {standardOrder.map((std) => (
              <option key={std} value={std}>{standardNames[std]} ({templates.filter((t) => t.standard === std).length})</option>
            ))}
          </select>
          {subCategories.length > 1 && <div className="popover-tabs">
            <button type="button" className={!tplSub ? 'active' : ''} onClick={() => setTplSub('')}>全部</button>
            {subCategories.map((sub) => (
              <button type="button" key={sub} className={tplSub === sub ? 'active' : ''} onClick={() => setTplSub(sub)}>{sub}</button>
            ))}
          </div>}
        </div>
        {standardOrder.filter((std) => !tplStd || tplStd === std).map((std) => {
          const q = tplQuery.trim().toLowerCase()
          const stdItems = templates.filter((item) => item.standard === std &&
            (!tplSub || (item.category ?? '通用') === tplSub) &&
            (!q || (item.name + ' ' + (item.category ?? '') + ' ' + standardNames[std]).toLowerCase().includes(q)))
          if (!stdItems.length) return null
          const subNames = [...new Set(stdItems.map((item) => item.category ?? '通用'))]
          return <details key={std} className="drawer-group" open>
            <summary>{standardNames[std]} ({stdItems.length})</summary>
            {subNames.map((sub) => {
              const group = stdItems.filter((item) => (item.category ?? '通用') === sub)
              return <div key={sub}>
                <div className="drawer-section-title">{sub} ({group.length})</div>
                <div className="drawer-templates">
                  {group.map((template) => <button className="drawer-template" key={template.id} onClick={() => openTemplate(template)}>
                    <div className="mini-preview"><SignSvgRenderer doc={previews.get(template.id)!} /></div>
                    <span title={template.name}>{template.name}</span>
                  </button>)}
                </div>
              </div>
            })}
          </details>
        })}
      </>}

      {drawer === 'components' && <>
        <div className="drawer-section-title">基础元素（点击或拖入画布）</div>
        <div className="component-list">
          {baseItems.map((item) => <button key={item.id} draggable onDragStart={(event) => drag(event, item.id)} onClick={() => add(item.id)}>
            <span className="comp-chip" style={{ background: item.bg, color: item.fg }}>{item.chip}</span>
            <span>{item.label}</span>
            <Plus size={13} className="push muted" />
          </button>)}
        </div>
        <details className="drawer-group" open>
          <summary>五大标准专用构件</summary>
          <div className="component-list">
            {standardItems.map((item) => <button key={item.id} draggable onDragStart={(event) => drag(event, item.id)} onClick={() => add(item.id)}>
              <span className="comp-chip" style={{ background: item.bg, color: item.fg }}>{item.chip}</span>
              <span>{item.label}</span>
              <Plus size={13} className="push muted" />
            </button>)}
          </div>
        </details>
        <details className="drawer-group">
          <summary>Minecraft 像素图案 (40)</summary>
          <div className="icon-grid compact-grid">
            {patterns.map((pattern) => <button key={pattern.name} title={pattern.name} aria-label={pattern.name}
              draggable onDragStart={(event) => drag(event, 'pattern:' + pattern.name)} onClick={() => add('pattern:' + pattern.name)}>
              <svg viewBox="0 0 7 7" shapeRendering="crispEdges" width="20" height="20" fill="currentColor" aria-hidden="true">
                {pattern.rectangles.map(([a, b, c, d], index) => <rect key={index} x={a} y={b} width={c - a} height={d - b} />)}
              </svg>
            </button>)}
          </div>
        </details>
        <details className="drawer-group">
          <summary>Minecraft 方块贴图</summary>
          <div className="component-list">
            {textureNames.map((name) => <button key={name} draggable onDragStart={(event) => drag(event, 'texture:' + name)} onClick={() => add('texture:' + name)}>
              <img src={'/textures/backgrounds/' + name + '.png'} alt="" />{textureLabels[name]}</button>)}
          </div>
        </details>
      </>}

      {drawer === 'icons' && <>
        <div className="library-controls">
          <input aria-label="搜索象形符号" placeholder={`搜索 ${pictograms.length} 个纯矢量实心符号…`} value={query} onChange={(event) => setQuery(event.target.value)} />
          <select aria-label="图标分类" value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="">所有分类 ({pictograms.length})</option>
            {categories.map((item) => <option key={item}>{item}</option>)}
          </select>
        </div>
        <PictogramGroups icons={icons} query={query} gridClass="icon-grid" renderTile={(pic) =>
          <button key={pic.id} aria-label={pic.name} title={pictogramTitle(pic)}
            draggable onDragStart={(event) => drag(event, 'pictogram:' + pic.id)} onClick={() => add('pictogram:' + pic.id)}>
            <svg viewBox="0 0 100 100" width="22" height="22" fill="currentColor" aria-hidden="true">
              {pic.paths.map((entry, idx) => <path key={idx} d={entry.d} fillRule={entry.fillRule} opacity={entry.opacity} />)}
            </svg>
            <small>{pic.name}</small>
          </button>} />
        {!icons.length && <p className="muted compact">没有匹配的符号</p>}
        <div className={'asset-drop ' + (dragging ? 'dragging' : '')}
          onDragOver={(event) => { if (event.dataTransfer.types.includes('Files')) { event.preventDefault(); setDragging(true) } }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault(); setDragging(false)
            void importAssets(event.dataTransfer.files)
          }}>
          <input type="file" accept=".svg,.png" multiple hidden ref={file} onChange={(event) => {
            if (event.target.files) void importAssets(event.target.files)
            event.currentTarget.value = ''
          }} />
          <button className="action" onClick={() => file.current?.click()}><ImagePlus size={14} /> 导入自定义 SVG / PNG</button>
          <small>支持导入地铁 Logo / 路徽，可拖放至此</small>
        </div>
        <div className="component-list">
          {assets.map((asset) => <div key={asset.id} className="asset-row">
            <button draggable onDragStart={(event) => drag(event, 'asset:' + asset.id)} onClick={() => add('asset:' + asset.id)}>
              <img src={assetSource(asset)} alt="" /><span>{asset.name}</span>
            </button>
            <button className="layer-action-btn" aria-label={'移除素材 ' + asset.name}
              onClick={() => void useAssets.getState().remove(asset.id).catch((error) => notify(String(error)))}><X size={13} /></button>
          </div>)}
        </div>
      </>}

      {drawer === 'layers' && <div style={{ padding: '6px 0' }}>
        {doc.nodes.length === 0 && <p className="muted compact">添加文本或构件后，图层将显示在这里。</p>}
        {doc.nodes.slice().reverse().map((node) => <div key={node.id}
          className={'layer-row ' + (selection.includes(node.id) ? 'selected ' : '') + (node.groupId ? 'grouped' : '')}
          draggable={!node.locked}
          onDragStart={(event) => { setReorder(node.id); event.dataTransfer.setData('application/x-sign-order', node.id) }}
          onDragOver={(event) => { if (reorder && !node.locked) event.preventDefault() }}
          onDrop={(event) => {
            event.preventDefault()
            const id = event.dataTransfer.getData('application/x-sign-order')
            if (id === node.id || node.locked) return
            store().edit((draft) => {
              const index = draft.nodes.findIndex((item) => item.id === id && !item.locked)
              if (index === -1) return
              const [moved] = draft.nodes.splice(index, 1)
              const target = draft.nodes.findIndex((item) => item.id === node.id)
              draft.nodes.splice(target + 1, 0, moved)
            })
          }}
          onDragEnd={() => setReorder(undefined)}>
          {renamingId === node.id ? (
            <input className="layer-rename-input" autoFocus value={renameDraft}
              onChange={(event) => setRenameDraft(event.target.value)}
              onBlur={() => commitRename(node.id)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') commitRename(node.id)
                if (event.key === 'Escape') setRenamingId(undefined)
              }} />
          ) : (
            <button className="layer-name"
              onDoubleClick={() => { if (!node.locked) { setRenamingId(node.id); setRenameDraft(node.name) } }}
              onClick={(event) => {
                const ids = node.groupId ? doc.nodes.filter((item) => item.groupId === node.groupId).map((item) => item.id) : [node.id]
                store().select(event.shiftKey ? selection.includes(node.id) ? selection.filter((key) => !ids.includes(key)) : [...selection, ...ids] : ids)
              }}>
              {node.type === 'text' ? <Type /> : node.type === 'arrow' ? <ArrowUpRight /> : <Square />}
              <span>{node.name}</span>
              {node.locked && <Lock size={11} className="push muted" />}
            </button>
          )}
          {!node.locked && <>
            <button className="layer-action-btn" title="复制图层" aria-label="复制图层"
              onClick={() => store().add([{ ...structuredClone(node), id: crypto.randomUUID(), x: node.x + 12, y: node.y + 12 }])}>
              <Copy size={12} />
            </button>
            <button className="layer-action-btn" title="删除图层" aria-label="删除图层"
              onClick={() => store().edit((draft) => { draft.nodes = draft.nodes.filter((item) => item.id !== node.id) })}>
              <Trash2 size={12} />
            </button>
          </>}
          <button className="layer-action-btn" title={node.visible ? '隐藏图层' : '显示图层'} aria-label={node.visible ? '隐藏图层' : '显示图层'} disabled={node.locked}
            onClick={() => store().edit((draft) => { const layer = draft.nodes.find((item) => item.id === node.id); if (layer) layer.visible = !layer.visible })}>
            {node.visible ? <Eye size={13} /> : <EyeOff size={13} />}
          </button>
        </div>)}
      </div>}
    </div>
  </aside>
}
