import {
  ArrowRight, Clock3, Compass, File, FolderOpen, Home, LayoutGrid,
  PanelsTopLeft, PenTool, Search, Settings, Signpost, TrainFront, Upload,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { SignSvgRenderer } from '../../renderer/SignSvgRenderer'
import { pictograms } from '../../assets/pictograms'
import { templates, templatesById, type Template } from '../../standards/registry'
import { stationDatabase } from '../../studio/data/stationDatabase'
import { MainSignSvg } from '../../studio/mainsign/MainSignSvg'
import { GbSignSvg } from '../../studio/gbsign/GbSignSvg'
import { instantiateMainSignPreset, mainSignPresets } from '../../studio/mainsign/presets'
import { StationSignSvg } from '../../studio/stasign/StationSignSvg'
import {
  createGbSign, createStationSign, isFreeboard, isGbSign, isMainSign, isStationSign, isWallSign,
  stationTemplateMeta, transitSystemNames,
  type DesignerKind, type StationTemplateId, type StudioDocument,
} from '../../studio/types/studio'
import { WallSignSvg } from '../../studio/wall/WallSignSvg'
import { instantiateWallSignPreset, wallSignPresets } from '../../studio/wall/presets'
import { standardNames, type StandardId } from '../../types/document'
import type { RecentProject } from '../../utils/projectFiles'
import { previews } from '../panels/LeftDrawer'

interface HubProps {
  view: 'home' | 'templates'
  collapsed: boolean
  go: (view: 'home' | 'templates') => void
  openDesigner: (kind: DesignerKind) => void
  openStudioDoc: (doc: StudioDocument) => void
  open: () => void
  recent: RecentProject[]
  openRecent: (project: RecentProject) => void
  useTemplate: (template: Template) => void
  onOpenSettings: () => void
}

const designerCards: { kind: DesignerKind; title: string; badge: string; desc: string; color: string; Icon: typeof Compass }[] = [
  {
    kind: 'mainsign', title: '导向标志设计器', badge: '积木流式引擎', color: '#3b82f6', Icon: Compass,
    desc: `${mainSignPresets.length} 套预置，支持线路标、月台号、列车种别与步行距离标签。`,
  },
  {
    kind: 'wall', title: '墙面标志设计器', badge: '三模块智能栏', color: '#10b981', Icon: PanelsTopLeft,
    desc: `${wallSignPresets.length} 套墙牌预置，可编辑行进方向、主信息区与车站设施。`,
  },
  {
    kind: 'stasign', title: '站名站牌设计器', badge: '3 步向导生成', color: '#f59e0b', Icon: TrainFront,
    desc: `${Object.keys(stationTemplateMeta).length} 套站牌模板、${stationDatabase.length} 座车站，支持马赛克色与 JR 双站号。`,
  },
  {
    kind: 'gbsign', title: '国标道路标志设计器', badge: 'GB 5768.2', color: '#4eb385', Icon: Signpost,
    desc: '检索国标标志，按设计速度生成牌面，编辑辅助牌和工程尺寸。',
  },
  {
    kind: 'freeboard', title: '自由画布', badge: '图层 / MC', color: '#8b5cf6', Icon: PenTool,
    desc: `${templates.length} 套模板、${pictograms.length} 枚矢量符号，支持自由图层与方块切片。`,
  },
]

const showcaseMainIds = ['ms-sh-longyang-maglev', 'ms-mtr-admiralty-platforms', 'ms-jr-tokyo-shinkansen-gates', 'ms-bj-xzm-10x']
const showcaseFreeboard = ['sh-ac-car', 'mtr-airport-express', 'jr-departure-board'].flatMap((id) => {
  const template = templatesById.get(id)
  return template ? [template] : []
})

function docKindLabel(doc: StudioDocument) {
  if (isMainSign(doc)) return `导向标志 · ${transitSystemNames[doc.system]}`
  if (isWallSign(doc)) return `墙面标志 · ${transitSystemNames[doc.system]}`
  if (isStationSign(doc)) return `站名站牌 · ${stationTemplateMeta[doc.template].name}`
  if (isGbSign(doc)) return '国标道路标志 · GB 5768.2-2022'
  return standardNames[doc.standard]
}

export function HomeHub({ view, collapsed, go, openDesigner, openStudioDoc, open, recent, openRecent, useTemplate, onOpenSettings }: HubProps) {
  const [search, setSearch] = useState('')
  const [tplScope, setTplScope] = useState<'studio' | 'freeboard'>('studio')
  const [filter, setFilter] = useState<StandardId | ''>('')
  const [subFilter, setSubFilter] = useState('')
  const templateView = view === 'templates'

  const mainPresetDocs = useMemo(() => mainSignPresets.map((p) => ({ preset: p, doc: instantiateMainSignPreset(p) })), [])
  const stationPreviewDocs = useMemo(() => (Object.keys(stationTemplateMeta) as StationTemplateId[]).map((tpl) => ({
    tpl,
    meta: stationTemplateMeta[tpl],
    doc: createStationSign(stationTemplateMeta[tpl].name, tpl),
  })), [])
  const wallPresetDocs = useMemo(() => wallSignPresets.map((preset) => ({ preset, doc: instantiateWallSignPreset(preset) })), [])

  const showcaseItems = useMemo(() => [
    ...showcaseMainIds.flatMap((id) => mainPresetDocs.filter(({ preset }) => preset.id === id).map(({ preset, doc }) =>
      ({ id, badge: `导向 · ${transitSystemNames[preset.system]}`, title: preset.name, doc }))),
    ...stationPreviewDocs.filter(({ tpl }) => ['sh-psd-strip', 'mtr-mosaic', 'jr-east', 'bj-standard'].includes(tpl)).map(({ tpl, meta, doc }) =>
      ({ id: tpl, badge: `站牌 · ${transitSystemNames[meta.system]}`, title: meta.name, doc })),
    ...wallPresetDocs.filter(({ preset }) => preset.system === 'mtr').map(({ preset, doc }) =>
      ({ id: preset.id, badge: '墙面 · 港铁 MTR', title: preset.name, doc })),
    { id: 'sc-gb-exit', badge: '国标 · 高速指路', title: '高速出口预告', doc: createGbSign('expressway-42') },
    { id: 'sc-gb-notice', badge: '国标 · 告示', title: '系安全带', doc: createGbSign('notice-2') },
    { id: 'sc-gb-road', badge: '国标 · 一般道路指路', title: '多行地点距离', doc: createGbSign('road-guide-8') },
  ], [mainPresetDocs, stationPreviewDocs, wallPresetDocs])

  const availableSubs = templateView && tplScope === 'freeboard' && filter
    ? [...new Set(templates.filter((t) => t.standard === filter).map((t) => t.category ?? '通用'))]
    : []

  const freeboardCards = templates.filter((template) =>
    (!filter || template.standard === filter)
    && (!subFilter || (template.category ?? '通用') === subFilter)
    && (template.name + ' ' + (template.category ?? '') + ' ' + standardNames[template.standard]).toLowerCase().includes(search.trim().toLowerCase()))

  const groupedSubs = [...new Set(freeboardCards.map((t) => `${standardNames[t.standard]} · ${t.category ?? '通用'}`))]
  const filteredMainPresets = mainPresetDocs.filter(({ preset }) =>
    !search.trim() || (preset.name + preset.category + transitSystemNames[preset.system]).toLowerCase().includes(search.trim().toLowerCase()))
  const filteredStationTpls = stationPreviewDocs.filter(({ meta }) =>
    !search.trim() || (meta.name + meta.desc + transitSystemNames[meta.system]).toLowerCase().includes(search.trim().toLowerCase()))
  const filteredWallPresets = wallPresetDocs.filter(({ preset }) =>
    (preset.name + transitSystemNames[preset.system]).toLowerCase().includes(search.trim().toLowerCase()))
  const recentResults = recent.filter((item) => item.document.name.toLowerCase().includes(search.trim().toLowerCase()))

  const renderThumb = (doc: StudioDocument) => {
    if (isMainSign(doc)) return <MainSignSvg doc={doc} />
    if (isWallSign(doc)) return <WallSignSvg doc={doc} />
    if (isStationSign(doc)) return <StationSignSvg doc={doc} />
    if (isGbSign(doc)) return <GbSignSvg doc={doc} />
    if (isFreeboard(doc)) return <SignSvgRenderer doc={doc} />
    return null
  }

  return <div className={'hub-layout ' + (collapsed ? 'collapsed' : '')}>
    <aside className="hub-sidebar">
      <nav aria-label="工作区">
        <button className={view === 'home' ? 'current' : ''} title="工作室首页" onClick={() => { go('home'); setSearch('') }}>
          <Home /><span>工作室首页</span>
        </button>
        <button className={templateView ? 'current' : ''} title="全量模板库" onClick={() => { go('templates'); setSearch('') }}>
          <LayoutGrid /><span>全量模板库</span>
        </button>
        <button title="打开项目" onClick={open}>
          <FolderOpen /><span>打开 .sign</span>
        </button>
      </nav>

      <div className="hub-sidebar-divider" />
      <div className="hub-sidebar-label">四大专用设计器</div>
      <nav aria-label="快速新建设计器">
        {designerCards.map(({ kind, title, color, Icon }) => (
          <button key={kind} title={title} onClick={() => openDesigner(kind)}>
            <Icon size={15} style={{ color }} /><span>{title}</span>
          </button>
        ))}
      </nav>

      <div className="hub-sidebar-divider" />
      <div className="hub-sidebar-label">国标与自由模板</div>
      <nav aria-label="快速筛选导视标准">
        {(['gb5768', 'shanghai-metro', 'mtr', 'jr', 'minecraft'] as const).map((std) => (
          <button key={std} title={standardNames[std]}
            className={templateView && tplScope === 'freeboard' && filter === std ? 'current' : ''}
            onClick={() => { go('templates'); setTplScope('freeboard'); setFilter(std); setSubFilter(''); setSearch('') }}>
            <span className="status-dot" style={{
              background: std === 'gb5768' ? '#006b44' : std === 'shanghai-metro' ? '#97d700' : std === 'mtr' ? '#0071ce' : std === 'jr' ? '#008c3c' : '#d97706',
            }} />
            <span>{standardNames[std]}</span>
          </button>
        ))}
      </nav>
      <div className="hub-sidebar-bottom-stack">
        <button className="hub-settings-btn" title="偏好设置 (Ctrl+,)" onClick={onOpenSettings}>
          <Settings size={15} /><span>偏好设置</span>
        </button>
        <div className="hub-sidebar-bottom"><span className="status-dot" /><span>全矢量离线引擎</span></div>
      </div>
    </aside>

    <main className="hub-main">
      <header className="hub-heading">
        <div>
          <h1>{templateView ? '全量纯矢量模板库' : 'Sign Generation 设计工作室'}</h1>
          <p>{templateView
            ? `轨交设计器预置及 ${templates.length} 套可编辑模板。`
            : '上海地铁、港铁重铁及機場快綫、JR 东日本首都圈、北京地铁与国标道路导视。'}</p>
        </div>
        {!templateView && <button className="studio-mini-btn" onClick={open}><Upload size={14} /> 导入 .sign</button>}
      </header>

      {/* 首页：四大专用设计器入口卡片 */}
      {!templateView && <>
        <section className="studio-designer-grid" aria-label="设计器入口">
          {designerCards.map(({ kind, title, badge, desc, color, Icon }) => (
            <button key={kind} className="studio-entry-card" onClick={() => openDesigner(kind)}>
              <div className="studio-entry-top">
                <span className="studio-entry-icon" style={{ background: color + '20', color, borderColor: color + '44' }}>
                  <Icon size={20} />
                </span>
                <span className="studio-badge-tag" style={{ color, borderColor: color + '44', background: color + '14' }}>{badge}</span>
              </div>
              <strong>{title}</strong>
              <p>{desc}</p>
              <span className="studio-entry-cta">立即进入 <ArrowRight size={13} /></span>
            </button>
          ))}
        </section>

        {/* 四城实时矢量示范作品 */}
        <section aria-label="示范作品">
          <header className="section-heading">
            <h2><Signpost size={15} /> 示范作品</h2>
            <button onClick={() => { go('templates'); setTplScope('studio'); setSearch('') }}>
              浏览全部模板与预置 <ArrowRight size={14} />
            </button>
          </header>
          <div className="template-grid">
            {showcaseItems.map((item) => (
              <button key={item.id} className="template-card" onClick={() => openStudioDoc(structuredClone(item.doc))}>
                <div className="template-preview">{renderThumb(item.doc)}</div>
                <div className="template-info"><small>{item.badge}</small><strong>{item.title}</strong><ArrowRight size={15} /></div>
              </button>
            ))}
            {showcaseFreeboard.map((template) => (
              <button key={template.id} className="template-card" onClick={() => useTemplate(template)}>
                <div className="template-preview"><SignSvgRenderer doc={previews.get(template.id)!} /></div>
                <div className="template-info"><small>自由画布 · {standardNames[template.standard]}</small><strong>{template.name}</strong><ArrowRight size={15} /></div>
              </button>
            ))}
          </div>
        </section>

        {/* 最近项目 */}
        <section>
          <header className="section-heading"><h2><Clock3 size={15} /> 最近项目</h2></header>
          {recentResults.length ? <div className="recent-table">
            <div className="recent-header"><span>项目</span><span>设计器 / 体系</span><span>最近打开</span></div>
            {recentResults.map((item) => <button key={item.id} onClick={() => openRecent(item)}>
              <span className="recent-name"><File size={15} /><span>{item.document.name}</span></span>
              <span className="muted">{docKindLabel(item.document)}</span>
              <time className="mono" dateTime={new Date(item.openedAt).toISOString()}>
                {new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium', timeStyle: 'short' }).format(item.openedAt)}
              </time>
            </button>)}
          </div> : <div className="empty-state"><File size={18} /> 打开或保存 .sign v2/v3 文件后，最近项目会显示在这里。</div>}
        </section>
      </>}

      {/* 模板库视图 */}
      {templateView && <>
        <div className="hub-filters">
          <div className="filter-options">
            <button className={tplScope === 'studio' ? 'active' : ''} onClick={() => setTplScope('studio')}>
              轨交专用设计器预置 ({mainSignPresets.length + stationPreviewDocs.length + wallPresetDocs.length})
            </button>
            <button className={tplScope === 'freeboard' ? 'active' : ''} onClick={() => setTplScope('freeboard')}>
              国标与自由画布模板 ({templates.length})
            </button>
          </div>
          <label className="search-field"><Search size={15} /><input aria-label="搜索模板"
            placeholder="搜索任意纯矢量模板或车站预置…" value={search} onChange={(e) => setSearch(e.target.value)} /></label>
        </div>

        {tplScope === 'studio' ? <>
          <div style={{ marginBottom: 24 }}>
            <header className="section-heading"><h2>导向标志预置 <span className="muted mono">({filteredMainPresets.length})</span></h2></header>
            <div className="template-grid">
              {filteredMainPresets.map(({ preset, doc }) => (
                <button key={preset.id} className="template-card" onClick={() => openStudioDoc(instantiateMainSignPreset(preset))}>
                  <div className="template-preview"><MainSignSvg doc={doc} /></div>
                  <div className="template-info"><small>{transitSystemNames[preset.system]} · {preset.category}</small><strong>{preset.name}</strong><ArrowRight size={15} /></div>
                </button>
              ))}
            </div>
          </div>

          <div style={{ marginBottom: 24 }}>
            <header className="section-heading"><h2>站名站牌模板 <span className="muted mono">({filteredStationTpls.length})</span></h2></header>
            <div className="template-grid">
              {filteredStationTpls.map(({ tpl, meta, doc }) => (
                <button key={tpl} className="template-card" onClick={() => openStudioDoc(createStationSign(meta.name, tpl))}>
                  <div className="template-preview">
                    <StationSignSvg doc={doc} />
                    <span className="template-size-badge">{meta.width}×{meta.height}</span>
                  </div>
                  <div className="template-info"><small>{transitSystemNames[meta.system]}</small><strong>{meta.name}</strong><ArrowRight size={15} /></div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <header className="section-heading"><h2>墙面标志预置 <span className="muted mono">({filteredWallPresets.length})</span></h2></header>
            <div className="template-grid">
              {filteredWallPresets.map(({ preset, doc }) => (
                <button key={preset.id} className="template-card" onClick={() => openStudioDoc(instantiateWallSignPreset(preset))}>
                  <div className="template-preview"><WallSignSvg doc={doc} /></div>
                  <div className="template-info"><small>{transitSystemNames[preset.system]}</small><strong>{preset.name}</strong><ArrowRight size={15} /></div>
                </button>
              ))}
            </div>
          </div>
        </> : <>
          <div className="hub-filters" style={{ marginTop: -8 }}>
            <div className="filter-options" aria-label="导视体系">
              <button className={!filter ? 'active' : ''} onClick={() => { setFilter(''); setSubFilter('') }}>全部 ({templates.length})</button>
              {Object.entries(standardNames).filter(([id]) => id !== 'custom').map(([id, name]) =>
                <button key={id} className={filter === id ? 'active' : ''} onClick={() => { setFilter(id as StandardId); setSubFilter('') }}>
                  {name} ({templates.filter((t) => t.standard === id).length})
                </button>)}
            </div>
          </div>
          {availableSubs.length > 1 && <div className="hub-filters" style={{ marginTop: -10 }}>
            <div className="filter-options" aria-label="子分类筛选">
              <button className={!subFilter ? 'active' : ''} onClick={() => setSubFilter('')}>全部子类</button>
              {availableSubs.map((sub) => (
                <button key={sub} className={subFilter === sub ? 'active' : ''} onClick={() => setSubFilter(sub)}>
                  {sub} ({templates.filter((t) => t.standard === filter && (t.category ?? '通用') === sub).length})
                </button>
              ))}
            </div>
          </div>}

          {groupedSubs.map((groupTitle) => {
            const groupCards = freeboardCards.filter((t) => `${standardNames[t.standard]} · ${t.category ?? '通用'}` === groupTitle)
            return <div key={groupTitle} style={{ marginBottom: 24 }}>
              <header className="section-heading"><h2>{groupTitle} <span className="muted mono">({groupCards.length})</span></h2></header>
              <div className="template-grid">
                {groupCards.map((template) => <button className="template-card" key={template.id} onClick={() => useTemplate(template)}>
                  <div className="template-preview">
                    <SignSvgRenderer doc={previews.get(template.id)!} />
                    <span className="template-size-badge">{template.size[0]}×{template.size[1]}</span>
                  </div>
                  <div className="template-info"><small>{template.category ?? standardNames[template.standard]}</small><strong>{template.name}</strong><ArrowRight size={15} /></div>
                </button>)}
              </div>
            </div>
          })}
          {!freeboardCards.length && <p className="empty-state">没有匹配的模板。</p>}
        </>}
      </>}
    </main>
  </div>
}
