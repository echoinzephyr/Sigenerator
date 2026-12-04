import DOMPurify from 'dompurify'
import {
  AlignCenter, AlignJustify, AlignLeft, AlignRight, ArrowLeft, ArrowRight,
  ChevronDown, ChevronRight, Copy, Database, Edit3, FolderInput, Layers,
  LayoutPanelLeft, Minus, Palette, Plus, RotateCcw, Search, SlidersHorizontal,
  Sparkles, SplitSquareVertical, Trash2, Upload, X,
} from 'lucide-react'
import { useMemo, useRef, useState, type ChangeEvent, type DragEvent, type PointerEvent } from 'react'
import { PictogramGroups } from '../../components/ui/PictogramGroups'
import { findPictograms, pictograms, pictogramTitle, systemFeaturedPictograms, type Pictogram } from '../../assets/pictograms'
import { resolveArrowGeometry } from '../../standards/arrows'
import { useSettings } from '../../store/settingsStore'
import type { Direction } from '../../types/document'
import { StudioViewport } from '../components/StudioViewport'
import { linesBySystem, stationDatabase, type StationPresetRecord } from '../data/stationDatabase'
import {
  block, boardSizePresets, jrTrainTypes, signThemeLabels, transitSystemNames, uid,
  type BlockKind, type BoardSizePreset, type GroupAlign, type LineBadgeVariant, type MainSignBlock,
  type MainSignDoc, type SignThemeMode, type TransitSystem,
} from '../types/studio'
import {
  appendBlockToFace, cloneBlockInFace, cloneGroupInFace, computeFaceLayout,
  deleteBlockInFace, deleteGroupInFace, insertBlockAtFlatIndex, moveBlockInFace,
  moveBlockToFlatIndex, moveGroupInFace, setGroupAlignInFace, toggleDividerBetween,
} from './layoutEngine'
import { BlockSvg, MainSignSvg } from './MainSignSvg'
import { buildMainSignFromStation, instantiateMainSignPreset, mainSignPresets } from './presets'

const directions8: { dir: Direction; label: string }[] = [
  { dir: 'left', label: '左' },
  { dir: 'up-left', label: '左上' },
  { dir: 'up', label: '上' },
  { dir: 'up-right', label: '右上' },
  { dir: 'right', label: '右' },
  { dir: 'down-right', label: '右下' },
  { dir: 'down', label: '下' },
  { dir: 'down-left', label: '左下' },
]

const variantLabels: { id: LineBadgeVariant; label: string }[] = [
  { id: 'sh-db-line', label: '上海规范' },
  { id: 'sh-square', label: '上海方块' },
  { id: 'mtr-pill', label: '港铁胶囊' },
  { id: 'jr-code', label: 'JR 站号' },
  { id: 'bj-classic', label: '北京经典' },
  { id: 'bj-ribbon', label: '启元色带' },
]
const jrServices = Object.keys(jrTrainTypes) as (keyof typeof jrTrainTypes)[]

function defaultVariantFor(system: TransitSystem): LineBadgeVariant {
  return system === 'shanghai' ? 'sh-db-line' : system === 'mtr' ? 'mtr-pill' : system === 'jr' ? 'jr-code' : 'bj-classic'
}

function defaultExitStyleFor(system: TransitSystem): Extract<BlockKind, { type: 'exit-badge' }>['style'] {
  return system === 'shanghai' ? 'sh-db-exit' : system === 'mtr' ? 'mtr-yellow' : system === 'jr' ? 'jr-yellow' : 'bj-box'
}

type LeftSectionId = 'lines' | 'arrows' | 'exits' | 'facilities' | 'text' | 'presets'
type RightSectionId = 'customBadge' | 'preview' | 'palette' | 'svgImport'

interface MainSignEditorProps {
  doc: MainSignDoc
  onChange: (mutate: (draft: MainSignDoc) => void) => void
  onReplace: (next: MainSignDoc) => void
  onConvertToFreeboard?: (svgEl: SVGSVGElement | null) => void
  notify: (msg: string) => void
}

export function MainSignEditor({ doc, onChange, onReplace, onConvertToFreeboard, notify }: MainSignEditorProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const defaultDividers = useSettings((s) => s.settings.showGroupDividersByDefault)
  useSettings((s) => s.settings.signFontOverrides)
  const [zoom, setZoom] = useState(85)
  const [showDividers, setShowDividers] = useState(defaultDividers)
  const [selected, setSelected] = useState<{ blockId: string; groupId: string } | null>(null)
  const [draggingBlockId, setDraggingBlockId] = useState<string | null>(null)
  const [dropFlatIndex, setDropFlatIndex] = useState<number | null>(null)
  const dragKindRef = useRef<BlockKind | null>(null)
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [badgeVariant, setBadgeVariant] = useState<LineBadgeVariant>(defaultVariantFor(doc.system))
  const [facilityFrame, setFacilityFrame] = useState<'none' | 'square' | 'color-square'>('none')
  const [facilityBg, setFacilityBg] = useState('#0071ce')
  const [showStationModal, setShowStationModal] = useState(false)
  const [stationSearch, setStationSearch] = useState('')
  const [stationSysFilter, setStationSysFilter] = useState<TransitSystem | 'all'>('all')
  const [showPanelManager, setShowPanelManager] = useState(false)

  // Dockable panel visibility
  const [showLeft, setShowLeft] = useState(true)
  const [showRight, setShowRight] = useState(true)
  const [openLeft, setOpenLeft] = useState<Record<LeftSectionId, boolean>>({
    lines: true, arrows: true, exits: true, facilities: false, text: true, presets: false,
  })
  const [openRight, setOpenRight] = useState<Record<RightSectionId, boolean>>({
    customBadge: true, preview: true, palette: true, svgImport: false,
  })

  // Custom line badge builder state
  const [customBadge, setCustomBadge] = useState({
    code: '2',
    cn: '2号线',
    en: 'Line 2',
    color: '#97d700',
    variant: defaultVariantFor(doc.system),
    threeLetter: '',
    textMode: 'auto' as 'auto' | 'light' | 'dark',
  })

  const face = doc.faces[doc.activeFaceIndex]
  const theme = signThemeLabels[doc.themeMode]
  const layout = useMemo(() => computeFaceLayout(face, doc.sizePreset), [face, doc.sizePreset])
  const sysLines = useMemo(() => linesBySystem(doc.system), [doc.system])

  const selectedEntry = useMemo(() => {
    if (!selected) return null
    for (const g of face.groups) {
      const item = g.items.find((b) => b.id === selected.blockId)
      if (item) return { group: g, item }
    }
    return null
  }, [face, selected])

  const editingBlock = useMemo(() => {
    if (!editingBlockId) return null
    for (const g of face.groups) {
      const item = g.items.find((b) => b.id === editingBlockId)
      if (item) return item
    }
    return null
  }, [face, editingBlockId])

  const filteredLines = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return sysLines
    return sysLines.filter((l) => l.code.toLowerCase().includes(q) || l.cn.toLowerCase().includes(q) || l.en.toLowerCase().includes(q))
  }, [sysLines, search])

  const matchingPictograms = useMemo(() => findPictograms(search), [search])
  const featuredIds = systemFeaturedPictograms[doc.system]
  const featuredPictograms = featuredIds.flatMap((id) => matchingPictograms.filter((pic) => pic.id === id))
  const otherPictograms = matchingPictograms.filter((pic) => !featuredIds.includes(pic.id))

  const filteredPresets = useMemo(() => {
    const q = search.trim().toLowerCase()
    return mainSignPresets.filter((p) => !q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q) || transitSystemNames[p.system].includes(q))
  }, [search])

  const filteredStations = useMemo(() => {
    const q = stationSearch.trim().toLowerCase()
    return stationDatabase.filter((s) => {
      if (stationSysFilter !== 'all' && s.system !== stationSysFilter) return false
      if (!q) return true
      return s.stationCn.toLowerCase().includes(q) || s.stationEn.toLowerCase().includes(q) || s.tag.toLowerCase().includes(q)
    })
  }, [stationSearch, stationSysFilter])

  function addBlock(newBlock: MainSignBlock) {
    onChange((draft) => {
      appendBlockToFace(draft.faces[draft.activeFaceIndex], newBlock)
    })
    setSelected({ blockId: newBlock.id, groupId: face.groups.at(-1)?.id ?? '' })
  }

  function facilityTile(pic: Pictogram) {
    const kind: BlockKind = { type: 'facility', symbolId: pic.id, frame: facilityFrame, bgColor: facilityBg }
    return <button key={pic.id} className="studio-tile-btn" title={pictogramTitle(pic)}
      draggable onDragStart={startPaletteDrag(kind)} onClick={() => addBlock(block(kind))}>
      <svg viewBox="0 0 100 100" width={22} height={22} fill="currentColor">
        {pic.paths.map((entry, idx) => <path key={idx} d={entry.d} fillRule={entry.fillRule} opacity={entry.opacity} />)}
      </svg>
      <span>{pic.name}</span>
    </button>
  }

  function computeDropIndex(clientX: number): number {
    const svgEl = svgRef.current
    if (!svgEl || layout.blocks.length === 0) return 0
    const rect = svgEl.getBoundingClientRect()
    if (rect.width <= 0) return layout.blocks.length
    const svgX = ((clientX - rect.left) / rect.width) * layout.width
    for (let i = 0; i < layout.blocks.length; i++) {
      const pb = layout.blocks[i]
      if (svgX < pb.x + pb.width / 2) return i
    }
    return layout.blocks.length
  }

  function startPaletteDrag(kind: BlockKind) {
    return (e: DragEvent<HTMLElement>) => {
      dragKindRef.current = kind
      e.dataTransfer.effectAllowed = 'copy'
      try { e.dataTransfer.setData('application/x-sign-block', JSON.stringify(kind)) } catch { /* ignore */ }
    }
  }

  function handleBoardDragOver(e: DragEvent<HTMLDivElement>) {
    e.dataTransfer.dropEffect = 'copy'
    setDropFlatIndex(computeDropIndex(e.clientX))
  }

  function handleBoardDrop(e: DragEvent<HTMLDivElement>) {
    let kind = dragKindRef.current
    if (!kind) {
      const raw = e.dataTransfer.getData('application/x-sign-block')
      if (raw) { try { kind = JSON.parse(raw) as BlockKind } catch { /* ignore */ } }
    }
    dragKindRef.current = null
    const idx = computeDropIndex(e.clientX)
    setDropFlatIndex(null)
    if (!kind) return
    const created = block(structuredClone(kind))
    onChange((draft) => {
      insertBlockAtFlatIndex(draft.faces[draft.activeFaceIndex], created, idx)
    })
    setSelected({ blockId: created.id, groupId: '' })
  }

  function handleBlockPointerDown(e: PointerEvent<SVGRectElement>, blockId: string, groupId: string) {
    if (e.button !== 0) return
    e.stopPropagation()
    const startX = e.clientX
    const startY = e.clientY
    let started = false
    let latestDrop: number | null = null

    const onMove = (ev: globalThis.PointerEvent) => {
      if (!started && Math.hypot(ev.clientX - startX, ev.clientY - startY) < 5) return
      if (!started) {
        started = true
        setDraggingBlockId(blockId)
      }
      latestDrop = computeDropIndex(ev.clientX)
      setDropFlatIndex(latestDrop)
    }

    const onUp = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      setDraggingBlockId(null)
      setDropFlatIndex(null)
      if (started && latestDrop !== null) {
        onChange((draft) => {
          moveBlockToFlatIndex(draft.faces[draft.activeFaceIndex], blockId, latestDrop!)
        })
        setSelected({ blockId, groupId })
      }
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
  }

  function mutateSelectedBlock(updater: (target: MainSignBlock) => void) {
    if (!editingBlockId) return
    onChange((draft) => {
      const f = draft.faces[draft.activeFaceIndex]
      for (const g of f.groups) {
        const found = g.items.find((b) => b.id === editingBlockId)
        if (found) { updater(found); return }
      }
    })
  }

  function handleSystemChange(sys: TransitSystem) {
    setBadgeVariant(defaultVariantFor(sys))
    setCustomBadge((prev) => {
      const firstLine = linesBySystem(sys)[0]
      return {
        ...prev,
        variant: defaultVariantFor(sys),
        code: firstLine?.code ?? prev.code,
        threeLetter: '',
        cn: firstLine?.cn ?? prev.cn,
        en: firstLine?.en ?? prev.en,
        color: firstLine?.color ?? prev.color,
      }
    })
    onChange((draft) => {
      draft.system = sys
    })
  }

  function handleImportStation(station: StationPresetRecord) {
    const built = buildMainSignFromStation(station)
    built.id = doc.id
    onReplace(built)
    setBadgeVariant(defaultVariantFor(station.system))
    setSelected(null)
    setShowStationModal(false)
    notify(`已按「${station.stationCn}」车站数据生成导向标志`)
  }

  function handleSvgUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const raw = String(reader.result ?? '')
      const clean = DOMPurify.sanitize(raw, { USE_PROFILES: { svg: true, svgFilters: true } })
      const docParser = new DOMParser().parseFromString(clean, 'image/svg+xml')
      const svgNode = docParser.querySelector('svg')
      if (!svgNode) { notify('SVG 文件解析失败'); return }
      let ratio = 1
      const vb = svgNode.getAttribute('viewBox')?.split(/[\s,]+/).map(Number)
      if (vb && vb.length === 4 && vb[2] > 0 && vb[3] > 0) ratio = vb[2] / vb[3]
      const dataUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(clean)
      addBlock(block({ type: 'custom-svg', name: file.name.replace(/\.svg$/i, ''), dataUrl, aspectRatio: ratio }))
      notify(`已插入自定义 SVG：${file.name}`)
    }
    reader.readAsText(file)
  }

  const toggleLeft = (id: LeftSectionId) => setOpenLeft((p) => ({ ...p, [id]: !p[id] }))
  const toggleRight = (id: RightSectionId) => setOpenRight((p) => ({ ...p, [id]: !p[id] }))

  const previewCustomBlock = useMemo<MainSignBlock>(() => ({
    id: 'preview-custom',
    kind: {
      type: 'line-badge',
      system: doc.system,
      ...customBadge,
      threeLetter: customBadge.variant === 'jr-code' ? customBadge.threeLetter : undefined,
    },
  }), [doc.system, customBadge])

  return <div className="studio-designer">
    {/* ── 顶部紧凑设计工具条 ── */}
    <div className="studio-subbar">
      <div className="studio-subbar-group">
        <span className="studio-subbar-label">体系</span>
        <div className="studio-seg">
          {(['shanghai', 'mtr', 'jr', 'beijing'] as TransitSystem[]).map((sys) => (
            <button key={sys} className={doc.system === sys ? 'active' : ''} onClick={() => handleSystemChange(sys)}>
              {transitSystemNames[sys]}
            </button>
          ))}
        </div>
      </div>

      <div className="studio-subbar-group">
        <span className="studio-subbar-label">尺寸</span>
        <select className="studio-select" value={doc.sizePreset}
          onChange={(e) => onChange((d) => { d.sizePreset = e.target.value as BoardSizePreset })}>
          {(Object.keys(boardSizePresets) as BoardSizePreset[]).map((key) => (
            <option key={key} value={key}>{boardSizePresets[key].label}</option>
          ))}
        </select>
      </div>

      <div className="studio-subbar-group">
        <span className="studio-subbar-label">配色</span>
        <div className="studio-theme-chips">
          {(Object.keys(signThemeLabels) as SignThemeMode[]).map((mode) => (
            <button key={mode} className={'studio-theme-chip ' + (doc.themeMode === mode ? 'active' : '')}
              title={signThemeLabels[mode].name + ' · ' + signThemeLabels[mode].desc}
              onClick={() => onChange((d) => { d.themeMode = mode })}>
              <span className="studio-swatch-dot" style={{ background: signThemeLabels[mode].bg, borderColor: signThemeLabels[mode].fg }} />
              <span>{signThemeLabels[mode].name.split(' ')[0]}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="studio-subbar-group push">
        <button className={'studio-mini-btn ' + (doc.dualFace ? 'active' : '')}
          onClick={() => onChange((d) => { d.dualFace = !d.dualFace; if (!d.dualFace) d.activeFaceIndex = 0 })}>
          <Layers size={13} /> {doc.dualFace ? '双面板' : '单面板'}
        </button>
        <button className="studio-mini-btn" onClick={() => setShowStationModal(true)}>
          <Database size={13} /> 导入车站
        </button>
        {onConvertToFreeboard && <button className="studio-mini-btn accent" onClick={() => onConvertToFreeboard(svgRef.current)}>
          <Sparkles size={13} /> 转入自由画布
        </button>}
      </div>
    </div>

    {/* ── 三栏主编辑区 ── */}
    <div className="studio-body">
      {/* 左侧可折叠手风琴素材栏 */}
      {showLeft && <aside className="studio-side left">
        <div className="studio-search-box">
          <Search size={13} />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="搜索线路 / 设施图标 / 模板…" />
          {search && <button onClick={() => setSearch('')} aria-label="清空搜索"><X size={12} /></button>}
        </div>

        <div className="studio-accordions">
          {/* 1. 线路标 */}
          <section className="studio-acc">
            <button className="studio-acc-hd" onClick={() => toggleLeft('lines')}>
              {openLeft.lines ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
              <span>线路标</span>
              <span className="studio-acc-count">{filteredLines.length}</span>
            </button>
            {openLeft.lines && <div className="studio-acc-bd">
              <div className="studio-chip-row">
                {variantLabels.map((v) => (
                  <button key={v.id} className={'studio-chip ' + (badgeVariant === v.id ? 'active' : '')}
                    onClick={() => setBadgeVariant(v.id)}>{v.label}</button>
                ))}
              </div>
              <div className="studio-line-grid">
                {filteredLines.map((line) => {
                  const kind: BlockKind = {
                    type: 'line-badge', system: line.system, variant: badgeVariant,
                    code: line.code, cn: line.system === 'jr' ? '01' : line.cn, en: line.en, color: line.color,
                  }
                  return <button key={line.system + '-' + line.code} className="studio-line-pill"
                    draggable onDragStart={startPaletteDrag(kind)}
                    style={{ borderColor: line.color + '88' }}
                    onClick={() => addBlock(block(kind))}>
                    <span className="studio-line-dot" style={{ background: line.color }} />
                    <span className="studio-line-name">{line.cn}</span>
                  </button>
                })}
              </div>
            </div>}
          </section>

          {/* 2. 方向指示 */}
          <section className="studio-acc">
            <button className="studio-acc-hd" onClick={() => toggleLeft('arrows')}>
              {openLeft.arrows ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
              <span>方向箭头</span>
            </button>
            {openLeft.arrows && <div className="studio-acc-bd">
              <div className="studio-icon-grid cols-4">
                {directions8.map(({ dir, label }) => {
                  const std = doc.system === 'shanghai' || doc.system === 'beijing' ? 'shanghai-metro' : doc.system
                  const geo = resolveArrowGeometry(std, dir)
                  const kind: BlockKind = { type: 'arrow', system: doc.system, dir }
                  return <button key={dir} className="studio-tile-btn" title={'点击或拖拽插入' + label + '箭头'}
                    draggable onDragStart={startPaletteDrag(kind)}
                    onClick={() => addBlock(block(kind))}>
                    <svg viewBox="0 0 100 100" width={22} height={22}>
                      <path fill="currentColor" transform={geo.rotate === undefined ? undefined : `rotate(${geo.rotate} 50 50)`} d={geo.d} />
                    </svg>
                    <span>{label}</span>
                  </button>
                })}
              </div>
            </div>}
          </section>

          {/* 3. 出口与分隔 */}
          <section className="studio-acc">
            <button className="studio-acc-hd" onClick={() => toggleLeft('exits')}>
              {openLeft.exits ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
              <span>出口、月台与导向标签</span>
            </button>
            {openLeft.exits && <div className="studio-acc-bd">
              <div className="studio-chip-row">
                {['1', '2', 'A', 'B1', '南口'].map((code) => {
                  const kind: BlockKind = { type: 'exit-badge', style: code === '南口' ? 'jr-yellow' : defaultExitStyleFor(doc.system), code }
                  return <button key={code} className="studio-chip" draggable onDragStart={startPaletteDrag(kind)}
                    onClick={() => addBlock(block(kind))}>
                    出口 {code}
                  </button>
                })}
                <button className="studio-chip" draggable onDragStart={startPaletteDrag({ type: 'exit-badge', style: 'bj-long', code: '出口', sub: 'Exit' })}
                  onClick={() => addBlock(block({ type: 'exit-badge', style: 'bj-long', code: '出口', sub: 'Exit' }))}>
                  长出口牌
                </button>
                <button className="studio-chip" draggable onDragStart={startPaletteDrag({ type: 'ribbon-tag', label: '出站', en: 'Exit', color: '#ffd100', textMode: 'dark' })}
                  onClick={() => addBlock(block({ type: 'ribbon-tag', label: '出站', en: 'Exit', color: '#ffd100', textMode: 'dark' }))}>
                  启元色块
                </button>
              </div>
              <div className="studio-chip-row" style={{ marginTop: 6 }}>
                {([
                  ...(doc.system === 'mtr' ? [['圆形月台号', { type: 'mtr-platform-circle', code: '1' }]] : []),
                  ...(doc.system === 'jr' ? jrServices.map((service) => [service, { type: 'jr-train-type', service }]) : []),
                  ['换乘步行', { type: 'transfer-walk', minutes: '3', distance: '180' }],
                ] as [string, BlockKind][]).map(([label, kind]) => <button key={label} className="studio-chip" draggable
                  onDragStart={startPaletteDrag(kind)} onClick={() => addBlock(block(kind))}>{label}</button>)}
              </div>
              <div className="studio-chip-row" style={{ marginTop: 6 }}>
                {([
                  ['line', '竖分隔线'],
                  ['spacer-sm', '小留白'],
                  ['spacer-md', '中留白'],
                  ['spacer-lg', '大留白'],
                ] as const).map(([st, lbl]) => {
                  const kind: BlockKind = { type: 'divider', style: st }
                  return <button key={st} className="studio-chip" draggable onDragStart={startPaletteDrag(kind)}
                    onClick={() => addBlock(block(kind))}>{lbl}</button>
                })}
              </div>
            </div>}
          </section>

          {/* 4. 文本与纵向分栏 */}
          <section className="studio-acc">
            <button className="studio-acc-hd" onClick={() => toggleLeft('text')}>
              {openLeft.text ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
              <span>文本、纵向分栏与缩放</span>
            </button>
            {openLeft.text && <div className="studio-acc-bd">
              <div className="studio-stack-btns">
                {([
                  ['1中1英 文本', { type: 'text', layout: '1cn-1en', cn: '换乘通道', en: 'Transfer Passage', align: 'left' }],
                  ['1中2英 文本', { type: 'text', layout: '1cn-2en', cn: '综合交通枢纽', en: 'Transportation', en2: 'Hub', align: 'left' }],
                  ['2中2英 文本', { type: 'text', layout: '2cn-2en', cn: '铁路出发', cn2: '长途汽车站', en: 'Railway Departure', en2: 'Coach Station', align: 'left' }],
                  ['日文振假名', { type: 'text', layout: 'ruby', cn: '山手線', ruby: 'やまのてせん', en: 'Yamanote Line', align: 'left' }],
                ] as [string, BlockKind][]).map(([lbl, kind]) => (
                  <button key={lbl} className="studio-chip" draggable onDragStart={startPaletteDrag(kind)} onClick={() => addBlock(block(kind))}>{lbl}</button>
                ))}
              </div>
              <div className="studio-chip-row" style={{ marginTop: 6 }}>
                <button className="studio-chip" onClick={() => addBlock(block({
                  type: 'vertical-split', ratio: 'equal', topAlign: 'left', bottomAlign: 'left',
                  topItems: [block({ type: 'text', layout: '1cn-1en', cn: '上栏内容', en: 'Top Row', align: 'left' })],
                  bottomItems: [block({ type: 'text', layout: '1cn-1en', cn: '下栏内容', en: 'Bottom Row', align: 'left' })],
                }))}><SplitSquareVertical size={12} /> 均分双栏</button>
                <button className="studio-chip" onClick={() => addBlock(block({
                  type: 'vertical-split', ratio: 'top-wide', topAlign: 'left', bottomAlign: 'left',
                  topItems: [block({ type: 'text', layout: '1cn-1en', cn: '主导向信息', en: 'Primary Info', align: 'left' })],
                  bottomItems: [block({ type: 'facility', symbolId: 'elevator', frame: 'none' }), block({ type: 'text', layout: '1cn-1en', cn: '无障碍电梯', en: 'Elevator', align: 'left' })],
                }))}>上宽下窄</button>
                <button className="studio-chip" onClick={() => addBlock(block({
                  type: 'vertical-split', ratio: 'bottom-wide', topAlign: 'left', bottomAlign: 'left',
                  topItems: [block({ type: 'text', layout: '1cn-1en', cn: '补充提示', en: 'Notice', align: 'left' })],
                  bottomItems: [block({ type: 'text', layout: '1cn-1en', cn: '主要目的地', en: 'Destination', align: 'left' })],
                }))}>上窄下宽</button>
              </div>
            </div>}
          </section>

          {/* 5. 车站设施 */}
          <section className="studio-acc">
            <button className="studio-acc-hd" onClick={() => toggleLeft('facilities')}>
              {openLeft.facilities ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
              <span>车站与公服设施</span>
              <span className="studio-acc-count">{matchingPictograms.length}</span>
            </button>
            {openLeft.facilities && <div className="studio-acc-bd">
              <div className="studio-chip-row" style={{ marginBottom: 6 }}>
                {(['none', 'square', 'color-square'] as const).map((fr) => (
                  <button key={fr} className={'studio-chip ' + (facilityFrame === fr ? 'active' : '')} onClick={() => setFacilityFrame(fr)}>
                    {fr === 'none' ? '无框' : fr === 'square' ? '线框' : '色块底'}
                  </button>
                ))}
                {facilityFrame === 'color-square' && <input type="color" value={facilityBg} onChange={(e) => setFacilityBg(e.target.value)} style={{ width: 24, height: 22, padding: 0, border: 'none', background: 'none' }} />}
              </div>
              <PictogramGroups icons={[...featuredPictograms, ...otherPictograms]} query={search}
                gridClass="studio-icon-grid cols-4" renderTile={facilityTile} />
              {!matchingPictograms.length && <p className="muted compact">没有匹配的符号</p>}
              {matchingPictograms.length === 0 && <p className="muted">未找到匹配的图标</p>}
            </div>}
          </section>

          {/* 6. 预置模板 */}
          <section className="studio-acc">
            <button className="studio-acc-hd" onClick={() => toggleLeft('presets')}>
              {openLeft.presets ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
              <span>预置经典导向</span>
              <span className="studio-acc-count">{filteredPresets.length}</span>
            </button>
            {openLeft.presets && <div className="studio-acc-bd">
              <div className="studio-preset-list">
                {filteredPresets.map((preset) => (
                  <button key={preset.id} className="studio-preset-item"
                    onClick={() => {
                      const next = instantiateMainSignPreset(preset)
                      next.id = doc.id
                      onReplace(next)
                      setBadgeVariant(defaultVariantFor(preset.system))
                      setSelected(null)
                      notify(`已套用预置：${preset.name}`)
                    }}>
                    <strong>{preset.name}</strong>
                    <span>{transitSystemNames[preset.system]} · {preset.category}</span>
                  </button>
                ))}
              </div>
            </div>}
          </section>
        </div>
      </aside>}

      {/* ── 中央网格实时编辑画布 (支持拖拽平移、滚轮缩放、左侧拖入、积木拖拽重排) ── */}
      <StudioViewport
        boardWidth={layout.width}
        boardHeight={layout.height}
        zoom={zoom}
        onZoomChange={setZoom}
        onBackgroundClick={() => setSelected(null)}
        onDragOverBoard={handleBoardDragOver}
        onDropBoard={handleBoardDrop}
        onDragLeaveBoard={() => setDropFlatIndex(null)}
        topOverlay={<div className="studio-canvas-float-top" onClick={(e) => e.stopPropagation()}>
          {doc.dualFace && <div className="studio-face-tabs">
            {([0, 1] as const).map((idx) => (
              <button key={idx} className={doc.activeFaceIndex === idx ? 'active' : ''}
                onClick={() => { setSelected(null); onChange((d) => { d.activeFaceIndex = idx }) }}>
                {doc.faces[idx].label}
              </button>
            ))}
          </div>}
          <button className="studio-float-btn danger" onClick={() => {
            onChange((d) => { d.faces[d.activeFaceIndex].groups = [] })
            setSelected(null)
          }}>
            <Trash2 size={13} /> 清空
          </button>
          <button className={'studio-float-btn ' + (showDividers ? 'success' : '')} onClick={() => setShowDividers((v) => !v)}
            title="点击积木之间的 + / − 圆钮可自由拆分或合并分组">
            <SplitSquareVertical size={13} /> 分组 {showDividers ? '开' : '关'}
          </button>
        </div>}
        emptyHint={face.groups.length === 0 ? <div className="studio-empty-hint">
          从左侧点击或拖拽任意线路标、箭头、出口或文本到画板上，也可点击顶部「导入车站」一键生成
        </div> : undefined}
        bottomOverlay={selectedEntry ? <div className="studio-context-bar" onClick={(e) => e.stopPropagation()}>
          <div className="studio-ctx-sec">
            <span className="studio-ctx-label">当前元素</span>
            <button title="左移" onClick={() => onChange((d) => moveBlockInFace(d.faces[d.activeFaceIndex], selectedEntry.item.id, -1))}><ArrowLeft size={13} /></button>
            <button title="右移" onClick={() => onChange((d) => moveBlockInFace(d.faces[d.activeFaceIndex], selectedEntry.item.id, 1))}><ArrowRight size={13} /></button>
            <button title="克隆元素" onClick={() => onChange((d) => { cloneBlockInFace(d.faces[d.activeFaceIndex], selectedEntry.item.id) })}><Copy size={13} /></button>
            <button className="primary" title="编辑内容" onClick={() => setEditingBlockId(selectedEntry.item.id)}><Edit3 size={13} /> 编辑</button>
            {selectedEntry.item.kind.type !== 'scale-wrapper' && <button title="套入缩放容器" onClick={() => onChange((d) => {
              const f = d.faces[d.activeFaceIndex]
              for (const g of f.groups) {
                const idx = g.items.findIndex((b) => b.id === selectedEntry.item.id)
                if (idx !== -1) {
                  const wrapped = block({ type: 'scale-wrapper', mode: 'center', child: structuredClone(g.items[idx]) })
                  g.items.splice(idx, 1, wrapped)
                  setSelected({ blockId: wrapped.id, groupId: g.id })
                  break
                }
              }
            })}>缩放</button>}
            <button className="danger" title="删除元素" onClick={() => {
              onChange((d) => deleteBlockInFace(d.faces[d.activeFaceIndex], selectedEntry.item.id))
              setSelected(null)
            }}><Trash2 size={13} /></button>
          </div>

          <div className="studio-ctx-divider" />

          <div className="studio-ctx-sec">
            <span className="studio-ctx-label">整组 ({selectedEntry.group.items.length}项)</span>
            {([
              ['left', AlignLeft, '左对齐'],
              ['center', AlignCenter, '居中对齐'],
              ['equidistant', AlignJustify, '等距分散'],
              ['right', AlignRight, '右对齐'],
            ] as [GroupAlign, typeof AlignLeft, string][]).map(([al, Icon, tip]) => (
              <button key={al} title={tip} className={selectedEntry.group.align === al ? 'active' : ''}
                onClick={() => onChange((d) => setGroupAlignInFace(d.faces[d.activeFaceIndex], selectedEntry.group.id, al))}>
                <Icon size={13} />
              </button>
            ))}
            <button title="整组左移" onClick={() => onChange((d) => moveGroupInFace(d.faces[d.activeFaceIndex], selectedEntry.group.id, -1))}>«</button>
            <button title="整组右移" onClick={() => onChange((d) => moveGroupInFace(d.faces[d.activeFaceIndex], selectedEntry.group.id, 1))}>»</button>
            <button title="克隆整组" onClick={() => onChange((d) => cloneGroupInFace(d.faces[d.activeFaceIndex], selectedEntry.group.id))}><Copy size={13} /></button>
            <button className="danger" title="删除整组" onClick={() => {
              onChange((d) => deleteGroupInFace(d.faces[d.activeFaceIndex], selectedEntry.group.id))
              setSelected(null)
            }}><Trash2 size={13} /></button>
          </div>
        </div> : undefined}
      >
        <MainSignSvg
          doc={doc}
          svgRef={svgRef}
          selectedBlockId={selected?.blockId}
          draggingBlockId={draggingBlockId}
          dropFlatIndex={dropFlatIndex}
          showDividers={showDividers}
          onSelectBlock={(blockId, groupId) => setSelected({ blockId, groupId })}
          onBlockPointerDown={handleBlockPointerDown}
          onToggleDivider={(afterFlatIndex) => onChange((draft) => {
            const f = draft.faces[draft.activeFaceIndex]
            f.groups = toggleDividerBetween(f.groups, afterFlatIndex)
          })}
        />
      </StudioViewport>

      {/* 右侧可停靠功能面板 */}
      {showRight && <aside className="studio-side right">
        <div className="studio-accordions">
          {/* 1. 自定义文字线路标生成器 */}
          <section className="studio-acc">
            <button className="studio-acc-hd" onClick={() => toggleRight('customBadge')}>
              {openRight.customBadge ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
              <span>自定义文字线路标</span>
            </button>
            {openRight.customBadge && <div className="studio-acc-bd">
              <div className="studio-badge-preview">
                <svg viewBox="0 0 180 76" width={180} height={76}>
                  <g transform="translate(24 4)">
                    <BlockSvg item={previewCustomBlock} width={132} height={68} fg="#ffffff" subFg="#cdd3de" dividerColor="rgba(255,255,255,0.2)" system={doc.system} />
                  </g>
                </svg>
              </div>
              <div className="studio-form-grid">
                <label className="studio-field"><span>样式</span>
                  <select value={customBadge.variant} onChange={(e) => setCustomBadge({ ...customBadge, variant: e.target.value as LineBadgeVariant })}>
                    {variantLabels.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
                  </select>
                </label>
                <label className="studio-field"><span>编号/代号</span>
                  <input value={customBadge.code} onChange={(e) => setCustomBadge({ ...customBadge, code: e.target.value })} />
                </label>
                <label className="studio-field"><span>中文名/数字</span>
                  <input value={customBadge.cn} onChange={(e) => setCustomBadge({ ...customBadge, cn: e.target.value })} />
                </label>
                <label className="studio-field"><span>英文名</span>
                  <input value={customBadge.en} onChange={(e) => setCustomBadge({ ...customBadge, en: e.target.value })} />
                </label>
                {customBadge.variant === 'jr-code' && <label className="studio-field"><span>三字母站码</span>
                  <input maxLength={3} value={customBadge.threeLetter} onChange={(e) =>
                    setCustomBadge({ ...customBadge, threeLetter: e.target.value.toUpperCase().replace(/[^A-Z]/g, '') })} />
                </label>}
                <label className="studio-field"><span>色标 HEX</span>
                  <div className="studio-color-input">
                    <input type="color" value={customBadge.color} onChange={(e) => setCustomBadge({ ...customBadge, color: e.target.value })} />
                    <input value={customBadge.color} onChange={(e) => setCustomBadge({ ...customBadge, color: e.target.value })} />
                  </div>
                </label>
                <label className="studio-field"><span>文字色</span>
                  <select value={customBadge.textMode} onChange={(e) => setCustomBadge({ ...customBadge, textMode: e.target.value as 'auto' | 'light' | 'dark' })}>
                    <option value="auto">自动对比</option>
                    <option value="light">纯白文字</option>
                    <option value="dark">深黑文字</option>
                  </select>
                </label>
              </div>
              <button className="studio-primary-btn" style={{ marginTop: 8, width: '100%' }}
                onClick={() => addBlock(block(previewCustomBlock.kind))}>
                <Plus size={14} /> 插入自定义线路标
              </button>
            </div>}
          </section>

          {/* 2. 顶部色带与双面预览缩略图 */}
          <section className="studio-acc">
            <button className="studio-acc-hd" onClick={() => toggleRight('preview')}>
              {openRight.preview ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
              <span>顶色带与画板预览</span>
            </button>
            {openRight.preview && <div className="studio-acc-bd">
              <div className="studio-row-between">
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>顶部线路色带</span>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <input type="color" value={face.topRibbonColor ?? '#97d700'}
                    onChange={(e) => onChange((d) => { d.faces[d.activeFaceIndex].topRibbonColor = e.target.value })} />
                  <button className="studio-chip" onClick={() => onChange((d) => {
                    const f = d.faces[d.activeFaceIndex]
                    f.topRibbonColor = f.topRibbonColor ? undefined : (sysLines[0]?.color ?? '#97d700')
                  })}>{face.topRibbonColor ? '隐藏' : '启用'}</button>
                </div>
              </div>
              <div className="studio-thumbs">
                {([0, ...(doc.dualFace ? [1] : [])] as (0 | 1)[]).map((idx) => (
                  <button key={idx} className={'studio-thumb-card ' + (doc.activeFaceIndex === idx ? 'active' : '')}
                    onClick={() => onChange((d) => { d.activeFaceIndex = idx })}>
                    <div className="studio-thumb-svg"><MainSignSvg doc={doc} faceIndex={idx} /></div>
                    <span>{doc.faces[idx].label}</span>
                  </button>
                ))}
              </div>
            </div>}
          </section>

          {/* 3. 官方色彩管理 */}
          <section className="studio-acc">
            <button className="studio-acc-hd" onClick={() => toggleRight('palette')}>
              {openRight.palette ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
              <span><Palette size={12} style={{ marginRight: 4, verticalAlign: -2 }} />官方线路色板</span>
            </button>
            {openRight.palette && <div className="studio-acc-bd">
              <p className="muted" style={{ fontSize: 11, margin: '0 0 6px' }}>左键设为自定义标色，右键/Shift点击设为顶部色带</p>
              <div className="studio-swatch-grid">
                {sysLines.map((line) => (
                  <button key={line.code} className="studio-swatch-btn" title={`${line.cn} (${line.color})`}
                    style={{ background: line.color }}
                    onClick={(e) => {
                      if (e.shiftKey) {
                        onChange((d) => { d.faces[d.activeFaceIndex].topRibbonColor = line.color })
                      } else {
                        setCustomBadge((prev) => ({ ...prev, color: line.color, code: line.code, cn: line.cn, en: line.en }))
                      }
                    }}
                    onContextMenu={(e) => {
                      e.preventDefault()
                      onChange((d) => { d.faces[d.activeFaceIndex].topRibbonColor = line.color })
                    }} />
                ))}
              </div>
            </div>}
          </section>

          {/* 4. 自定义 SVG 素材导入 */}
          <section className="studio-acc">
            <button className="studio-acc-hd" onClick={() => toggleRight('svgImport')}>
              {openRight.svgImport ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
              <span>自定义 SVG 导入</span>
            </button>
            {openRight.svgImport && <div className="studio-acc-bd">
              <input ref={fileInputRef} type="file" accept=".svg,image/svg+xml" hidden onChange={handleSvgUpload} />
              <button className="studio-chip" style={{ width: '100%', justifyContent: 'center', padding: '8px 10px' }}
                onClick={() => fileInputRef.current?.click()}>
                <Upload size={13} /> 导入本地 .SVG 矢量图标
              </button>
            </div>}
          </section>
        </div>
      </aside>}
    </div>

    {/* ── 底部缩放滑块与面板管理器 ── */}
    <div className="studio-bottom-bar">
      <span className="mono">{layout.width} × {layout.height} px · {theme.name}</span>
      <span className="muted">共 {face.groups.length} 组 · {layout.blocks.length} 个元素</span>
      <div className="studio-zoom-wrap push">
        <button aria-label="缩小" onClick={() => setZoom((z) => Math.max(20, z - 10))}><Minus size={13} /></button>
        <input type="range" min={20} max={200} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} aria-label="缩放比例" />
        <button aria-label="放大" onClick={() => setZoom((z) => Math.min(200, z + 10))}><Plus size={13} /></button>
        <span className="mono" style={{ minWidth: 38, textAlign: 'right' }}>{zoom}%</span>
        <button title="重置缩放" aria-label="重置缩放" onClick={() => setZoom(85)}><RotateCcw size={12} /></button>
      </div>
      <div style={{ position: 'relative' }}>
        <button className={'studio-mini-btn ' + (showPanelManager ? 'active' : '')} onClick={() => setShowPanelManager((v) => !v)}>
          <LayoutPanelLeft size={13} /> 面板管理
        </button>
        {showPanelManager && <div className="studio-panel-popover">
          <div className="studio-popover-title"><SlidersHorizontal size={12} /> 停靠面板管理</div>
          <label><input type="checkbox" checked={showLeft} onChange={(e) => setShowLeft(e.target.checked)} /> 左侧素材工具栏</label>
          <label><input type="checkbox" checked={showRight} onChange={(e) => setShowRight(e.target.checked)} /> 右侧自定义与色板栏</label>
          <div className="studio-chip-row" style={{ marginTop: 8 }}>
            <button className="studio-chip" onClick={() => {
              setOpenLeft({ lines: true, arrows: true, exits: true, facilities: true, text: true, presets: true })
              setOpenRight({ customBadge: true, preview: true, palette: true, svgImport: true })
            }}>全部展开</button>
            <button className="studio-chip" onClick={() => {
              setOpenLeft({ lines: false, arrows: false, exits: false, facilities: false, text: false, presets: false })
              setOpenRight({ customBadge: false, preview: false, palette: false, svgImport: false })
            }}>全部折叠</button>
            <button className="studio-chip" onClick={() => {
              setShowLeft(true); setShowRight(true); setZoom(85)
              setOpenLeft({ lines: true, arrows: true, exits: true, facilities: false, text: true, presets: false })
              setOpenRight({ customBadge: true, preview: true, palette: true, svgImport: false })
            }}>重置布局</button>
          </div>
        </div>}
      </div>
    </div>

    {/* ── 车站数据库导入弹窗 ── */}
    {showStationModal && <div className="studio-modal-backdrop" onClick={() => setShowStationModal(false)}>
      <div className="studio-modal" onClick={(e) => e.stopPropagation()}>
        <header className="dialog-header">
          <h2><FolderInput size={16} style={{ marginRight: 6, verticalAlign: -3 }} />从内置车站数据库一键生成导向</h2>
          <button onClick={() => setShowStationModal(false)}><X size={16} /></button>
        </header>
        <div className="studio-modal-body">
          <div className="studio-row-between" style={{ gap: 8, marginBottom: 10 }}>
            <div className="studio-seg">
              {(['all', 'shanghai', 'mtr', 'jr', 'beijing'] as const).map((s) => (
                <button key={s} className={stationSysFilter === s ? 'active' : ''} onClick={() => setStationSysFilter(s)}>
                  {s === 'all' ? '全部' : transitSystemNames[s]}
                </button>
              ))}
            </div>
            <input className="studio-input-sm" value={stationSearch} onChange={(e) => setStationSearch(e.target.value)} placeholder="筛选车站名…" />
          </div>
          <div className="studio-station-grid">
            {filteredStations.map((st) => (
              <button key={st.id} className="studio-station-card" onClick={() => handleImportStation(st)}>
                <div className="studio-station-title">
                  <strong>{st.stationCn}</strong>
                  <span className="studio-badge-tag">{transitSystemNames[st.system]}</span>
                </div>
                <span className="muted" style={{ fontSize: 11 }}>{st.stationEn} · {st.tag}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>}

    {/* ── 元素内容精细编辑弹窗 ── */}
    {editingBlock && <BlockEditModal
      item={editingBlock}
      system={doc.system}
      onClose={() => setEditingBlockId(null)}
      onUpdate={mutateSelectedBlock}
    />}
  </div>
}

interface BlockEditProps {
  item: MainSignBlock
  system: TransitSystem
  onClose: () => void
  onUpdate: (updater: (target: MainSignBlock) => void) => void
}

function BlockEditModal({ item, system, onClose, onUpdate }: BlockEditProps) {
  return <div className="studio-modal-backdrop" onClick={onClose}>
    <div className="studio-modal narrow" onClick={(e) => e.stopPropagation()}>
      <header className="dialog-header">
        <h2>编辑积木属性</h2>
        <button onClick={onClose}><X size={16} /></button>
      </header>
      <div className="studio-modal-body">
        <BlockEditFields item={item} system={system} onClose={onClose} onUpdate={onUpdate} />
      </div>
      <footer className="dialog-footer">
        <button className="action primary" onClick={onClose}>完成</button>
      </footer>
    </div>
  </div>
}

function BlockEditFields({ item, system, onClose, onUpdate }: BlockEditProps) {
  const k = item.kind
  return <>
        {k.type === 'text' && <div className="studio-form-grid single">
          <label className="studio-field"><span>文本排版</span>
            <select value={k.layout} onChange={(e) => onUpdate((b) => { if (b.kind.type === 'text') b.kind.layout = e.target.value as typeof k.layout })}>
              <option value="1cn-1en">1中1英</option>
              <option value="1cn-2en">1中2英</option>
              <option value="2cn-2en">2中2英</option>
              <option value="ruby">日文振假名 (Ruby)</option>
            </select>
          </label>
          {k.layout === 'ruby' && <label className="studio-field"><span>振假名 / 注音</span>
            <input value={k.ruby ?? ''} onChange={(e) => onUpdate((b) => { if (b.kind.type === 'text') b.kind.ruby = e.target.value })} />
          </label>}
          <label className="studio-field"><span>主中文 / 主标题</span>
            <input value={k.cn} onChange={(e) => onUpdate((b) => { if (b.kind.type === 'text') b.kind.cn = e.target.value })} />
          </label>
          {k.layout === '2cn-2en' && <label className="studio-field"><span>第二行中文</span>
            <input value={k.cn2 ?? ''} onChange={(e) => onUpdate((b) => { if (b.kind.type === 'text') b.kind.cn2 = e.target.value })} />
          </label>}
          <label className="studio-field"><span>英文 / 罗马音</span>
            <input value={k.en} onChange={(e) => onUpdate((b) => { if (b.kind.type === 'text') b.kind.en = e.target.value })} />
          </label>
          {(k.layout === '1cn-2en' || k.layout === '2cn-2en') && <label className="studio-field"><span>第二行英文</span>
            <input value={k.en2 ?? ''} onChange={(e) => onUpdate((b) => { if (b.kind.type === 'text') b.kind.en2 = e.target.value })} />
          </label>}
          <label className="studio-field"><span>对齐方式</span>
            <select value={k.align} onChange={(e) => onUpdate((b) => { if (b.kind.type === 'text') b.kind.align = e.target.value as 'left' | 'center' | 'right' })}>
              <option value="left">左对齐</option><option value="center">居中</option><option value="right">右对齐</option>
            </select>
          </label>
        </div>}

        {k.type === 'line-badge' && <div className="studio-form-grid">
          <label className="studio-field"><span>徽章样式</span>
            <select value={k.variant} onChange={(e) => onUpdate((b) => { if (b.kind.type === 'line-badge') b.kind.variant = e.target.value as LineBadgeVariant })}>
              {variantLabels.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
            </select>
          </label>
          <label className="studio-field"><span>线路代号</span>
            <input value={k.code} onChange={(e) => onUpdate((b) => { if (b.kind.type === 'line-badge') b.kind.code = e.target.value })} />
          </label>
          <label className="studio-field"><span>中文 / 番线</span>
            <input value={k.cn} onChange={(e) => onUpdate((b) => { if (b.kind.type === 'line-badge') b.kind.cn = e.target.value })} />
          </label>
          <label className="studio-field"><span>英文</span>
            <input value={k.en} onChange={(e) => onUpdate((b) => { if (b.kind.type === 'line-badge') b.kind.en = e.target.value })} />
          </label>
          {k.variant === 'jr-code' && <label className="studio-field"><span>三字母站码</span>
            <input maxLength={3} value={k.threeLetter ?? ''} onChange={(e) => onUpdate((b) => {
              if (b.kind.type === 'line-badge') b.kind.threeLetter = e.target.value.toUpperCase().replace(/[^A-Z]/g, '')
            })} />
          </label>}
          <label className="studio-field"><span>线路色</span>
            <div className="studio-color-input">
              <input type="color" value={k.color} onChange={(e) => onUpdate((b) => { if (b.kind.type === 'line-badge') b.kind.color = e.target.value })} />
              <input value={k.color} onChange={(e) => onUpdate((b) => { if (b.kind.type === 'line-badge') b.kind.color = e.target.value })} />
            </div>
          </label>
          <label className="studio-field"><span>文字颜色</span>
            <select value={k.textMode ?? 'auto'} onChange={(e) => onUpdate((b) => { if (b.kind.type === 'line-badge') b.kind.textMode = e.target.value as 'auto' | 'light' | 'dark' })}>
              <option value="auto">自动</option><option value="light">白色</option><option value="dark">黑色</option>
            </select>
          </label>
        </div>}

        {k.type === 'exit-badge' && <div className="studio-form-grid single">
          <label className="studio-field"><span>出口标样式</span>
            <select value={k.style} onChange={(e) => onUpdate((b) => { if (b.kind.type === 'exit-badge') b.kind.style = e.target.value as typeof k.style })}>
              <option value="sh-db-exit">上海规范黄字</option>
              <option value="sh-yellow">上海黄底数字</option>
              <option value="mtr-yellow">港铁黄底字母</option>
              <option value="bj-box">北京方框字母</option>
              <option value="bj-long">北京长出口牌</option>
              <option value="jr-yellow">JR 黄底黑框</option>
            </select>
          </label>
          <label className="studio-field"><span>出口编号/文字</span>
            <input value={k.code} onChange={(e) => onUpdate((b) => { if (b.kind.type === 'exit-badge') b.kind.code = e.target.value })} />
          </label>
          {k.style === 'bj-long' && <label className="studio-field"><span>英文副标</span>
            <input value={k.sub ?? 'Exit'} onChange={(e) => onUpdate((b) => { if (b.kind.type === 'exit-badge') b.kind.sub = e.target.value })} />
          </label>}
        </div>}

        {k.type === 'arrow' && <div className="studio-form-grid single">
          <label className="studio-field"><span>箭头体系风格</span>
            <select value={k.system} onChange={(e) => onUpdate((b) => { if (b.kind.type === 'arrow') b.kind.system = e.target.value as TransitSystem })}>
              {(['shanghai', 'mtr', 'jr', 'beijing'] as TransitSystem[]).map((s) => <option key={s} value={s}>{transitSystemNames[s]}</option>)}
            </select>
          </label>
          <div className="studio-icon-grid cols-4">
            {directions8.map(({ dir, label }) => (
              <button key={dir} className={'studio-chip ' + (k.dir === dir ? 'active' : '')}
                onClick={() => onUpdate((b) => { if (b.kind.type === 'arrow') b.kind.dir = dir })}>{label}</button>
            ))}
          </div>
        </div>}

        {k.type === 'facility' && <div className="studio-form-grid single">
          <label className="studio-field"><span>边框样式</span>
            <select value={k.frame} onChange={(e) => onUpdate((b) => { if (b.kind.type === 'facility') b.kind.frame = e.target.value as typeof k.frame })}>
              <option value="none">无框</option><option value="square">线框</option><option value="color-square">彩色方块底</option>
            </select>
          </label>
          {k.frame === 'color-square' && <label className="studio-field"><span>底色</span>
            <input type="color" value={k.bgColor ?? '#0071ce'} onChange={(e) => onUpdate((b) => { if (b.kind.type === 'facility') b.kind.bgColor = e.target.value })} />
          </label>}
          <label className="studio-field"><span>更换设施图标</span>
            <select value={k.symbolId} onChange={(e) => onUpdate((b) => { if (b.kind.type === 'facility') b.kind.symbolId = e.target.value })}>
              {pictograms.map((pic) => <option key={pic.id} value={pic.id}>{pic.category} · {pic.name}</option>)}
            </select>
          </label>
        </div>}

        {k.type === 'ribbon-tag' && <div className="studio-form-grid single">
          <label className="studio-field"><span>中文主标</span>
            <input value={k.label} onChange={(e) => onUpdate((b) => { if (b.kind.type === 'ribbon-tag') b.kind.label = e.target.value })} />
          </label>
          <label className="studio-field"><span>英文副标</span>
            <input value={k.en} onChange={(e) => onUpdate((b) => { if (b.kind.type === 'ribbon-tag') b.kind.en = e.target.value })} />
          </label>
          <label className="studio-field"><span>色块颜色</span>
            <div className="studio-color-input">
              <input type="color" value={k.color} onChange={(e) => onUpdate((b) => { if (b.kind.type === 'ribbon-tag') b.kind.color = e.target.value })} />
              <input value={k.color} onChange={(e) => onUpdate((b) => { if (b.kind.type === 'ribbon-tag') b.kind.color = e.target.value })} />
            </div>
          </label>
        </div>}

        {k.type === 'mtr-platform-circle' && <div className="studio-form-grid">
          <label className="studio-field"><span>月台编号</span>
            <input value={k.code} onChange={(e) => onUpdate((b) => { if (b.kind.type === 'mtr-platform-circle') b.kind.code = e.target.value })} />
          </label>
          <label className="studio-field"><span>圆形底色</span>
            <input type="color" value={k.color ?? '#0071ce'} onChange={(e) => onUpdate((b) => { if (b.kind.type === 'mtr-platform-circle') b.kind.color = e.target.value })} />
          </label>
        </div>}

        {k.type === 'jr-train-type' && <div className="studio-form-grid single">
          <label className="studio-field"><span>列車種別</span>
            <select value={k.service} onChange={(e) => onUpdate((b) => {
              if (b.kind.type === 'jr-train-type') b.kind.service = e.target.value as typeof k.service
            })}>
              {jrServices.map((service) => <option key={service}>{service}</option>)}
            </select>
          </label>
          <label className="studio-field"><span>英文種別</span>
            <input value={k.en ?? jrTrainTypes[k.service].en} onChange={(e) => onUpdate((b) => { if (b.kind.type === 'jr-train-type') b.kind.en = e.target.value })} />
          </label>
          <label className="studio-field"><span>种别色</span>
            <input type="color" value={k.color ?? jrTrainTypes[k.service].color} onChange={(e) => onUpdate((b) => { if (b.kind.type === 'jr-train-type') b.kind.color = e.target.value })} />
          </label>
        </div>}

        {k.type === 'transfer-walk' && <div className="studio-form-grid single">
          <label className="studio-field"><span>步行时间（分钟）</span>
            <input value={k.minutes} onChange={(e) => onUpdate((b) => { if (b.kind.type === 'transfer-walk') b.kind.minutes = e.target.value })} />
          </label>
          <label className="studio-field"><span>步行距离（米）</span>
            <input value={k.distance} onChange={(e) => onUpdate((b) => { if (b.kind.type === 'transfer-walk') b.kind.distance = e.target.value })} />
          </label>
          <label className="studio-field"><span>标签颜色</span>
            <input type="color" value={k.color ?? '#ffffff'} onChange={(e) => onUpdate((b) => { if (b.kind.type === 'transfer-walk') b.kind.color = e.target.value })} />
          </label>
          {k.color && <button className="studio-chip" onClick={() => onUpdate((b) => { if (b.kind.type === 'transfer-walk') delete b.kind.color })}>使用主题文字色</button>}
        </div>}

        {k.type === 'vertical-split' && <div className="studio-form-grid single">
          <label className="studio-field"><span>上下高度比例</span>
            <select value={k.ratio} onChange={(e) => onUpdate((b) => { if (b.kind.type === 'vertical-split') b.kind.ratio = e.target.value as typeof k.ratio })}>
              <option value="equal">均分 (50% / 50%)</option>
              <option value="top-wide">上宽下窄 (60% / 40%)</option>
              <option value="bottom-wide">上窄下宽 (40% / 60%)</option>
            </select>
          </label>
          {(['top', 'bottom'] as const).map((slot) => {
            const items = slot === 'top' ? k.topItems : k.bottomItems
            return <div key={slot} className="studio-split-editor-box">
              <div className="studio-row-between">
                <strong>{slot === 'top' ? '上栏元素' : '下栏元素'} ({items.length})</strong>
                <div className="studio-chip-row">
                  <button className="studio-chip" onClick={() => onUpdate((b) => {
                    if (b.kind.type !== 'vertical-split') return
                    const arr = slot === 'top' ? b.kind.topItems : b.kind.bottomItems
                    const ln = linesBySystem(system)[0]
                    arr.push(block({ type: 'line-badge', system, variant: defaultVariantFor(system), code: ln.code, cn: ln.cn, en: ln.en, color: ln.color }))
                  })}>+线路</button>
                  <button className="studio-chip" onClick={() => onUpdate((b) => {
                    if (b.kind.type !== 'vertical-split') return
                    const arr = slot === 'top' ? b.kind.topItems : b.kind.bottomItems
                    arr.push(block({ type: 'text', layout: '1cn-1en', cn: '目的地', en: 'Destination', align: 'left' }))
                  })}>+文本</button>
                  <button className="studio-chip" onClick={() => onUpdate((b) => {
                    if (b.kind.type !== 'vertical-split') return
                    const arr = slot === 'top' ? b.kind.topItems : b.kind.bottomItems
                    arr.push(block({ type: 'facility', symbolId: 'elevator', frame: 'none' }))
                  })}>+设施</button>
                </div>
              </div>
              {items.map((child, idx) => {
                const updateChild = (update: (target: MainSignBlock) => void) => onUpdate((b) => {
                  if (b.kind.type !== 'vertical-split') return
                  const target = (slot === 'top' ? b.kind.topItems : b.kind.bottomItems).find((entry) => entry.id === child.id)
                  if (target) update(target)
                })
                return <div key={child.id}>
                  <div className="studio-split-item-row">
                    {child.kind.type === 'text' ? <>
                      <input value={child.kind.cn} placeholder="中文" onChange={(e) => updateChild((target) => {
                        if (target.kind.type === 'text') target.kind.cn = e.target.value
                      })} />
                      <input value={child.kind.en} placeholder="英文" onChange={(e) => updateChild((target) => {
                        if (target.kind.type === 'text') target.kind.en = e.target.value
                      })} />
                    </> : <span className="muted" style={{ fontSize: 12, flex: 1 }}>{child.kind.type === 'line-badge' ? `线路标 ${child.kind.cn}` : child.kind.type === 'facility' ? `设施 ${child.kind.symbolId}` : child.kind.type}</span>}
                    <button className="studio-chip" aria-label="删除分栏元素" onClick={() => onUpdate((b) => {
                      if (b.kind.type !== 'vertical-split') return
                      const arr = slot === 'top' ? b.kind.topItems : b.kind.bottomItems
                      arr.splice(idx, 1)
                    })}><Trash2 size={12} /></button>
                  </div>
                  <details className="studio-split-editor-box">
                    <summary>编辑属性</summary>
                    <BlockEditFields item={child} system={system} onClose={onClose} onUpdate={updateChild} />
                  </details>
                </div>
              })}
            </div>
          })}
        </div>}

        {k.type === 'scale-wrapper' && <div className="studio-form-grid single">
          <label className="studio-field"><span>缩放模式</span>
            <select value={k.mode} onChange={(e) => onUpdate((b) => { if (b.kind.type === 'scale-wrapper') b.kind.mode = e.target.value as typeof k.mode })}>
              <option value="center">居中缩小 (78%)</option>
              <option value="ribbon">色带紧凑 (72%)</option>
              <option value="bottom">底部贴齐 (78%)</option>
            </select>
          </label>
          <button className="studio-chip" onClick={() => {
            onUpdate((b) => {
              if (b.kind.type === 'scale-wrapper') {
                const unwrapped = structuredClone(b.kind.child)
                b.kind = unwrapped.kind
                b.id = uid()
              }
            })
            onClose()
          }}>解除缩放容器包装</button>
        </div>}

        {k.type === 'divider' && <div className="studio-form-grid single">
          <label className="studio-field"><span>分隔样式</span>
            <select value={k.style} onChange={(e) => onUpdate((b) => { if (b.kind.type === 'divider') b.kind.style = e.target.value as typeof k.style })}>
              <option value="line">竖分隔线</option>
              <option value="spacer-sm">小留白</option>
              <option value="spacer-md">中留白</option>
              <option value="spacer-lg">大留白</option>
            </select>
          </label>
        </div>}
  </>
}
