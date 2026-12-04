import {
  ArrowRight, Clock3, Compass, File, FolderOpen, Home, LayoutGrid,
  PanelsTopLeft, PenTool, Search, Settings, Signpost, TrainFront, Upload,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { SignSvgRenderer } from '../../renderer/SignSvgRenderer'
import { templates, type Template } from '../../standards/registry'
import { MainSignSvg } from '../../studio/mainsign/MainSignSvg'
import { instantiateMainSignPreset, mainSignPresets } from '../../studio/mainsign/presets'
import { StationSignSvg } from '../../studio/stasign/StationSignSvg'
import {
  createStationSign, createWallSign, isFreeboard, isMainSign, isStationSign, isWallSign,
  stationTemplateMeta, transitSystemNames,
  type DesignerKind, type StationTemplateId, type StudioDocument,
} from '../../studio/types/studio'
import { WallSignSvg } from '../../studio/wall/WallSignSvg'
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
    desc: '支持 +/− 自由分组与对齐、纵向分栏、5 种配色、双面板与自定义线路标。',
  },
  {
    kind: 'wall', title: '墙面标志设计器', badge: '三模块智能栏', color: '#10b981', Icon: PanelsTopLeft,
    desc: '顶部箭头 / 中部主区 / 底部设施固定结构，长牌、短白、短彩一键切换。',
  },
  {
    kind: 'stasign', title: '站名站牌设计器', badge: '3 步向导生成', color: '#f59e0b', Icon: TrainFront,
    desc: '内置四城车站库，支持普通站、终点站与多交路双色带站台，6 套纯矢量规范。',
  },
  {
    kind: 'freeboard', title: '国标与自由画布', badge: 'GB 5768 / MC', color: '#8b5cf6', Icon: PenTool,
    desc: '60 套纯矢量国标/轨交/MC 模板、104 枚实心符号、自由图层与方块切片导出。',
  },
]

function docKindLabel(doc: StudioDocument) {
  if (isMainSign(doc)) return `导向标志 · ${transitSystemNames[doc.system]}`
  if (isWallSign(doc)) return `墙面标志 · ${transitSystemNames[doc.system]}`
  if (isStationSign(doc)) return `站名站牌 · ${stationTemplateMeta[doc.template].name}`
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
  const wallPreviewDoc = useMemo(() => createWallSign('上海地铁 · 墙面长牌', 'shanghai'), [])

  const showcaseItems = useMemo(() => [
    { id: 'sc-sh', badge: '导向 · 上海地铁', title: '人民广场 · 换乘与出站导向', doc: mainPresetDocs[0].doc },
    { id: 'sc-mtr', badge: '导向 · 港铁 MTR', title: '中環 · 港島綫/荃灣綫月台吊牌', doc: mainPresetDocs[4].doc },
    { id: 'sc-jr', badge: '导向 · JR 东日本', title: '東京駅 · 山手線/中央線改札案内', doc: mainPresetDocs[7].doc },
    { id: 'sc-bj-sta', badge: '站牌 · 多交路双色带', title: '郭公庄 · 房山线 / 9号线双色带站牌', doc: createStationSign('郭公庄 · 站名牌', 'bj-standard') },
    { id: 'sc-jr-sta', badge: '站牌 · JR 东日本', title: '東 京 · 駅名標 (JY 01)', doc: createStationSign('東 京 · 駅名標', 'jr-east') },
    { id: 'sc-mtr-sta', badge: '站牌 · 港铁马赛克', title: '中環 · 纸皮石马赛克站名牌', doc: createStationSign('中環 · 站名牌', 'mtr-mosaic') },
    { id: 'sc-bj-ms', badge: '导向 · 北京地铁', title: '西直门 · 经典蓝底综合导向', doc: mainPresetDocs[10].doc },
    { id: 'sc-wall', badge: '墙面 · 三模块长牌', title: '人民广场 · 2号线墙面导向长牌', doc: wallPreviewDoc },
  ], [mainPresetDocs, wallPreviewDoc])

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
  const recentResults = recent.filter((item) => item.document.name.toLowerCase().includes(search.trim().toLowerCase()))

  const renderThumb = (doc: StudioDocument) => {
    if (isMainSign(doc)) return <MainSignSvg doc={doc} />
    if (isWallSign(doc)) return <WallSignSvg doc={doc} />
    if (isStationSign(doc)) return <StationSignSvg doc={doc} />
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
            ? '涵盖轨交导向预置、6 大标准站名牌、墙面三模块及 60 套 GB 5768 / 轨交 / MC 自由模板，全部纯矢量可编辑。'
            : '四合一轨交与道路标志工作站 —— 覆盖上海地铁、港铁 MTR、JR 东日本、北京地铁与国标 GB 5768.2-2022。'}</p>
        </div>
        {!templateView && <button className="studio-mini-btn" onClick={open}><Upload size={14} /> 导入 .sign</button>}
      </header>

      {/* 首页：四大专用设计器入口卡片 */}
      {!templateView && <>
        <section className="studio-designer-grid" aria-label="四大设计器入口">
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
        <section aria-label="四城示范作品">
          <header className="section-heading">
            <h2><Signpost size={15} /> 四城精选示范作品（点击直接进入对应设计器编辑）</h2>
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
              轨交专用设计器预置 ({mainSignPresets.length + stationPreviewDocs.length + 1})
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
            <header className="section-heading"><h2>六大标准站名站牌模板 <span className="muted mono">({filteredStationTpls.length})</span></h2></header>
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
            <header className="section-heading"><h2>墙面三模块标志</h2></header>
            <div className="template-grid">
              {(['shanghai', 'mtr', 'jr', 'beijing'] as const).map((sys) => {
                const wDoc = createWallSign(`${transitSystemNames[sys]} · 墙面导向牌`, sys)
                return <button key={sys} className="template-card" onClick={() => openStudioDoc(wDoc)}>
                  <div className="template-preview"><WallSignSvg doc={wDoc} /></div>
                  <div className="template-info"><small>{transitSystemNames[sys]}</small><strong>{transitSystemNames[sys]} · 墙面三模块长牌</strong><ArrowRight size={15} /></div>
                </button>
              })}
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
