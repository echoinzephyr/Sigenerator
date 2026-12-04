import {
  ArrowDown, ArrowUp, Minus, Plus, RotateCcw, Sparkles, Trash2,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { findPictograms, pictograms, pictogramsById, systemFeaturedPictograms } from '../../assets/pictograms'
import { resolveArrowGeometry } from '../../standards/arrows'
import type { Direction } from '../../types/document'
import { StudioViewport } from '../components/StudioViewport'
import { linesBySystem } from '../data/stationDatabase'
import {
  block, createWallSign, transitSystemNames, wallSpecMeta,
  type BlockKind, type LineBadgeVariant, type MainSignBlock, type TransitSystem, type WallSignDoc, type WallSpec,
} from '../types/studio'
import { WallSignSvg, type WallModuleId } from './WallSignSvg'
import { instantiateWallSignPreset, wallSignPresets } from './presets'

const dirs: { dir: Direction; label: string }[] = [
  { dir: 'up', label: '向前' },
  { dir: 'up-left', label: '左上' },
  { dir: 'up-right', label: '右上' },
  { dir: 'left', label: '向左' },
  { dir: 'right', label: '向右' },
  { dir: 'down-left', label: '左下' },
  { dir: 'down', label: '向下' },
  { dir: 'down-right', label: '右下' },
]

const wallFacilityIds = ['elevator', 'wheelchair', 'escalator-up', 'escalator-down', 'stairs', 'restroom', 'transfer', 'ticket', 'exit', 'bus', 'taxi', 'high-speed-rail', 'departures', 'parking', 'info', 'wifi']

function variantFor(sys: TransitSystem): LineBadgeVariant {
  return sys === 'shanghai' ? 'sh-db-line' : sys === 'mtr' ? 'mtr-pill' : sys === 'jr' ? 'jr-code' : 'bj-classic'
}

export function WallSignEditor({
  doc, onChange, onReplace, onConvertToFreeboard, notify,
}: {
  doc: WallSignDoc
  onChange: (mutate: (draft: WallSignDoc) => void) => void
  onReplace: (next: WallSignDoc) => void
  onConvertToFreeboard?: (svgEl: SVGSVGElement | null) => void
  notify: (msg: string) => void
}) {
  const svgRef = useRef<SVGSVGElement>(null)
  const [activeModule, setActiveModule] = useState<WallModuleId>('middle')
  const [zoom, setZoom] = useState(72)
  const [facilitySearch, setFacilitySearch] = useState('')
  const [showAllFacilities, setShowAllFacilities] = useState(false)
  const sysLines = linesBySystem(doc.system)
  const activeItems = activeModule === 'middle' ? doc.middleBlocks : activeModule === 'bottom' ? doc.bottomBlocks : []
  const featured = systemFeaturedPictograms[doc.system]
  const facilityIds = facilitySearch.trim() || showAllFacilities
    ? findPictograms(facilitySearch).map((pic) => pic.id)
    : [...featured, ...wallFacilityIds]
  const featuredMatches = featured.filter((id) => facilityIds.includes(id))

  function facilityTile(id: string) {
    const pic = pictogramsById.get(id)
    if (!pic) return null
    return <button key={id} className="studio-tile-btn" title={pic.name}
      onClick={() => pushItem('bottom', block({ type: 'facility', symbolId: id, frame: 'square' }))}>
      <svg viewBox="0 0 100 100" width={20} height={20} fill="currentColor">
        {pic.paths.map((entry, idx) => <path key={idx} d={entry.d} fillRule={entry.fillRule} opacity={entry.opacity} />)}
      </svg>
      <span>{pic.name}</span>
    </button>
  }

  function editItem(index: number, edit: (kind: BlockKind) => void) {
    onChange((draft) => {
      const item = (activeModule === 'middle' ? draft.middleBlocks : draft.bottomBlocks)[index]
      if (item) edit(item.kind)
    })
  }

  function pushItem(mod: 'middle' | 'bottom', item: MainSignBlock) {
    onChange((draft) => {
      if (mod === 'middle') draft.middleBlocks.push(item)
      else draft.bottomBlocks.push(item)
    })
  }

  function moveItem(mod: 'middle' | 'bottom', idx: number, delta: -1 | 1) {
    onChange((draft) => {
      const arr = mod === 'middle' ? draft.middleBlocks : draft.bottomBlocks
      const target = idx + delta
      if (target < 0 || target >= arr.length) return
      const [moved] = arr.splice(idx, 1)
      arr.splice(target, 0, moved)
    })
  }

  function removeItem(mod: 'middle' | 'bottom', idx: number) {
    onChange((draft) => {
      const arr = mod === 'middle' ? draft.middleBlocks : draft.bottomBlocks
      arr.splice(idx, 1)
    })
  }

  const specInfo = wallSpecMeta[doc.spec]
  const arrowStd = doc.system === 'shanghai' || doc.system === 'beijing' ? 'shanghai-metro' : doc.system

  return <div className="studio-designer">
    {/* 顶部工具栏 */}
    <div className="studio-subbar">
      <div className="studio-subbar-group">
        <span className="studio-subbar-label">体系</span>
        <div className="studio-seg">
          {(['shanghai', 'mtr', 'jr', 'beijing'] as TransitSystem[]).map((sys) => (
            <button key={sys} className={doc.system === sys ? 'active' : ''}
              onClick={() => onChange((d) => {
                d.system = sys
                if (d.spec === 'sh-db-strip' && sys !== 'shanghai') d.spec = 'short-white'
              })}>
              {transitSystemNames[sys]}
            </button>
          ))}
        </div>
      </div>

      <div className="studio-subbar-group">
        <span className="studio-subbar-label">版式规格</span>
        <div className="studio-seg">
          {(Object.keys(wallSpecMeta) as WallSpec[]).filter((sp) => sp !== 'sh-db-strip' || doc.system === 'shanghai').map((sp) => (
            <button key={sp} className={doc.spec === sp ? 'active' : ''}
              onClick={() => onChange((d) => { d.spec = sp })}>
              {sp === 'sh-db-strip' ? '墙面信息带' : sp === 'tall' ? '长标志牌' : sp === 'short-white' ? '短牌·白底' : '短牌·彩底'}
            </button>
          ))}
        </div>
      </div>

      {doc.spec === 'sh-db-strip' && <label className="wizard-check">
        <input type="checkbox" checked={Boolean(doc.darkLowerStrip)} onChange={(event) => onChange((d) => { d.darkLowerStrip = event.target.checked })} />
        <span>深灰下带</span>
      </label>}

      <div className="studio-subbar-group">
        <span className="studio-subbar-label">主题色</span>
        <input type="color" value={doc.themeColor} onChange={(e) => onChange((d) => { d.themeColor = e.target.value })} />
        <div style={{ display: 'flex', gap: 4 }}>
          {sysLines.slice(0, 6).map((ln) => (
            <button key={ln.code} className="studio-swatch-mini" style={{ background: ln.color }}
              title={ln.cn} onClick={() => onChange((d) => { d.themeColor = ln.color })} />
          ))}
        </div>
      </div>

      <div className="studio-subbar-group push">
        <select className="studio-input-sm" aria-label="快捷墙面预置" value="" onChange={(e) => {
          const preset = wallSignPresets.find((item) => item.id === e.target.value)
          if (!preset) return
          onReplace({ ...instantiateWallSignPreset(preset), id: doc.id })
          setActiveModule('middle')
          notify(`已套用预置：${preset.name}`)
        }}>
          <option value="" disabled>快捷墙面预置</option>
          {wallSignPresets.map((preset) => <option key={preset.id} value={preset.id}>{preset.name}</option>)}
        </select>
        {onConvertToFreeboard && <button className="studio-mini-btn accent" onClick={() => onConvertToFreeboard(svgRef.current)}>
          <Sparkles size={13} /> 转入自由画布
        </button>}
      </div>
    </div>

    <div className="studio-body">
      {/* 左侧动态模块素材栏：严格按当前选中模块过滤 */}
      <aside className="studio-side left wide">
        <div className="studio-module-tabs">
          <button className={activeModule === 'top' ? 'active' : ''} onClick={() => setActiveModule('top')}>1 顶部方向</button>
          <button className={activeModule === 'middle' ? 'active' : ''} onClick={() => setActiveModule('middle')}>2 中部主区</button>
          <button className={activeModule === 'bottom' ? 'active' : ''} onClick={() => setActiveModule('bottom')}>3 底部设施</button>
        </div>

        <div className="studio-accordions" style={{ padding: 12 }}>
          {activeModule === 'top' && <div>
            <p className="studio-section-hint">模块 1 仅放置顶部主导向箭头，点击任意方向立即切换：</p>
            <div className="studio-icon-grid cols-4">
              {dirs.map(({ dir, label }) => {
                const geo = resolveArrowGeometry(arrowStd, dir)
                return <button key={dir} className={'studio-tile-btn ' + (doc.topArrow === dir ? 'active' : '')}
                  onClick={() => onChange((d) => { d.topArrow = dir })}>
                  <svg viewBox="0 0 100 100" width={24} height={24}>
                    <path fill="currentColor" transform={geo.rotate === undefined ? undefined : `rotate(${geo.rotate} 50 50)`} d={geo.d} />
                  </svg>
                  <span>{label}</span>
                </button>
              })}
            </div>
          </div>}

          {activeModule === 'middle' && <div className="studio-module-body">
            <p className="studio-section-hint">模块 2 用于放置线路标、站名/换乘双语文本：</p>
            <div className="studio-chip-row">
              <button className="studio-chip" onClick={() => pushItem('middle', block({ type: 'text', layout: '1cn-1en', cn: '换乘通道', en: 'Transfer Passage', align: 'center' }))}>+ 中英主文本</button>
              <button className="studio-chip" onClick={() => pushItem('middle', block({ type: 'text', layout: 'ruby', cn: '山手線', ruby: 'やまのてせん', en: 'Yamanote Line', align: 'center' }))}>+ 振假名文本</button>
              <button className="studio-chip" onClick={() => pushItem('middle', block({ type: 'ribbon-tag', label: '出站', en: 'Exit', color: '#ffd100', textMode: 'dark' }))}>+ 色带标签</button>
            </div>

            <div className="studio-sub-label">添加线路标</div>
            <div className="studio-line-grid">
              {sysLines.map((ln) => (
                <button key={ln.code} className="studio-line-pill" style={{ borderColor: ln.color + '88' }}
                  onClick={() => pushItem('middle', block({
                    type: 'line-badge', system: ln.system, variant: variantFor(ln.system),
                    code: ln.code, cn: ln.system === 'jr' ? '01' : ln.cn, en: ln.en, color: ln.color,
                  }))}>
                  <span className="studio-line-dot" style={{ background: ln.color }} />
                  <span className="studio-line-name">{ln.cn}</span>
                </button>
              ))}
            </div>
          </div>}

          {activeModule === 'bottom' && <div className="studio-module-body">
            <p className="studio-section-hint">模块 3 用于放置出口编号与车站无障碍/换乘设施图标：</p>
            <div className="studio-sub-label">出口标</div>
            <div className="studio-chip-row">
              {['1', '2', 'A', 'B1', '南口'].map((code) => (
                <button key={code} className="studio-chip" onClick={() => pushItem('bottom', block({
                  type: 'exit-badge',
                  style: code === '南口' ? 'jr-yellow' : doc.system === 'mtr' ? 'mtr-yellow' : doc.system === 'beijing' ? 'bj-box' : doc.system === 'shanghai' ? 'sh-db-exit' : 'sh-yellow',
                  code,
                }))}>+ 出口 {code}</button>
              ))}
            </div>
            <div className="studio-sub-label">设施图标</div>
            <div className="studio-row-between" style={{ gap: 6 }}>
              <input className="studio-input-sm" aria-label="搜索设施图标" placeholder={`搜索 ${pictograms.length} 枚图标`} value={facilitySearch}
                onChange={(e) => setFacilitySearch(e.target.value)} />
              {!facilitySearch.trim() && <button className="studio-chip" onClick={() => setShowAllFacilities((value) => !value)}>{showAllFacilities ? '仅显示常用' : '显示全部'}</button>}
            </div>
            {featuredMatches.length > 0 && <>
              <div className="studio-sub-label">{transitSystemNames[doc.system]} · {featuredMatches.length} 枚专属图标</div>
              <div className="studio-icon-grid cols-4">{featuredMatches.map(facilityTile)}</div>
            </>}
            <div className="studio-icon-grid cols-4" style={{ marginTop: 8 }}>{facilityIds.filter((id) => !featured.includes(id)).map(facilityTile)}</div>
            {facilityIds.length === 0 && <p className="muted">未找到匹配的图标</p>}
          </div>}

          {/* 当前模块内元素列表与直接编辑 */}
          {(activeModule === 'middle' || activeModule === 'bottom') && <div className="studio-module-items">
            <div className="studio-sub-label">当前模块元素 ({activeItems.length})</div>
            {activeItems.map((item, idx) => (
              <div key={item.id} className="studio-wall-item-card">
                <div className="studio-row-between">
                  <strong>
                    {item.kind.type === 'text' ? '双语文本' : item.kind.type === 'line-badge' ? `线路标 · ${item.kind.cn}`
                      : item.kind.type === 'exit-badge' ? `出口标 · ${item.kind.code}` : item.kind.type === 'facility' ? `设施 · ${item.kind.symbolId}` : item.kind.type}
                  </strong>
                  <div style={{ display: 'flex', gap: 3 }}>
                    <button className="studio-icon-btn" title="上移" onClick={() => moveItem(activeModule, idx, -1)}><ArrowUp size={12} /></button>
                    <button className="studio-icon-btn" title="下移" onClick={() => moveItem(activeModule, idx, 1)}><ArrowDown size={12} /></button>
                    <button className="studio-icon-btn danger" title="删除" onClick={() => removeItem(activeModule, idx)}><Trash2 size={12} /></button>
                  </div>
                </div>
                {item.kind.type === 'text' && <div className="studio-inline-inputs">
                  <input value={item.kind.cn} placeholder="中文" onChange={(e) => onChange((d) => {
                    const target = (activeModule === 'middle' ? d.middleBlocks : d.bottomBlocks)[idx]
                    if (target?.kind.type === 'text') target.kind.cn = e.target.value
                  })} />
                  <input value={item.kind.en} placeholder="英文" onChange={(e) => onChange((d) => {
                    const target = (activeModule === 'middle' ? d.middleBlocks : d.bottomBlocks)[idx]
                    if (target?.kind.type === 'text') target.kind.en = e.target.value
                  })} />
                </div>}
                {item.kind.type === 'exit-badge' && <div className="studio-inline-inputs">
                  <input value={item.kind.code} placeholder="出口编号" onChange={(e) => onChange((d) => {
                    const target = (activeModule === 'middle' ? d.middleBlocks : d.bottomBlocks)[idx]
                    if (target?.kind.type === 'exit-badge') target.kind.code = e.target.value
                  })} />
                </div>}
                {item.kind.type === 'line-badge' && <div className="studio-form-grid">
                  <label className="studio-field"><span>线路代号</span>
                    <input value={item.kind.code} onChange={(e) => editItem(idx, (kind) => { if (kind.type === 'line-badge') kind.code = e.target.value })} />
                  </label>
                  <label className="studio-field"><span>线路色</span>
                    <input type="color" value={item.kind.color} onChange={(e) => editItem(idx, (kind) => { if (kind.type === 'line-badge') kind.color = e.target.value })} />
                  </label>
                  <label className="studio-field"><span>线路名称</span>
                    <input value={item.kind.cn} onChange={(e) => editItem(idx, (kind) => { if (kind.type === 'line-badge') kind.cn = e.target.value })} />
                  </label>
                  <label className="studio-field"><span>英文</span>
                    <input value={item.kind.en} onChange={(e) => editItem(idx, (kind) => { if (kind.type === 'line-badge') kind.en = e.target.value })} />
                  </label>
                </div>}
                {item.kind.type === 'transfer-walk' && <div className="studio-form-grid">
                  <label className="studio-field"><span>步行分钟</span>
                    <input value={item.kind.minutes} onChange={(e) => editItem(idx, (kind) => { if (kind.type === 'transfer-walk') kind.minutes = e.target.value })} />
                  </label>
                  <label className="studio-field"><span>步行距离（米）</span>
                    <input value={item.kind.distance} onChange={(e) => editItem(idx, (kind) => { if (kind.type === 'transfer-walk') kind.distance = e.target.value })} />
                  </label>
                </div>}
              </div>
            ))}
            {activeItems.length === 0 && <p className="muted" style={{ fontSize: 12 }}>当前模块为空，请在上方点击添加元素</p>}
          </div>}
        </div>
      </aside>

      {/* 中央画布 (支持拖拽平移、滚轮缩放、自适应视口) */}
      <StudioViewport
        boardWidth={specInfo.width}
        boardHeight={specInfo.height}
        zoom={zoom}
        onZoomChange={setZoom}
        topOverlay={<div className="studio-canvas-float-top">
          <button className="studio-float-btn danger" onClick={() => {
            const fresh = createWallSign(doc.name, doc.system)
            fresh.id = doc.id
            onReplace(fresh)
            notify('已重置墙面标志默认布局')
          }}>
            <RotateCcw size={13} /> 重置默认
          </button>
        </div>}
      >
        <WallSignSvg doc={doc} svgRef={svgRef} activeModule={activeModule} onSelectModule={setActiveModule} />
      </StudioViewport>
    </div>

    {/* 底部缩放条 */}
    <div className="studio-bottom-bar">
      <span className="mono">{specInfo.label} · {transitSystemNames[doc.system]}</span>
      {doc.spec === 'sh-db-strip' && <details className="wall-viewing-distance">
        <summary>附录 D · 视距与字高</summary>
        <div className="wall-viewing-distance-note">
          <p>观察距离与最小字高（中文 / 英文）</p>
          <ul>
            <li>30 m · 120 / 90 mm</li><li>20 m · 80 / 60 mm</li><li>10 m · 40 / 30 mm</li>
            <li>4–5 m · 20 / 15 mm</li><li>1–2 m · 9 / 7 mm</li>
          </ul>
          <p>最小图形符号高度</p>
          <ul><li>15 m · 150 mm</li><li>15–30 m · 180 mm</li><li>30–38 m · 200 mm</li></ul>
        </div>
      </details>}
      <div className="studio-zoom-wrap push">
        <button aria-label="缩小" onClick={() => setZoom((z) => Math.max(30, z - 10))}><Minus size={13} /></button>
        <input type="range" min={30} max={150} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} aria-label="缩放比例" />
        <button aria-label="放大" onClick={() => setZoom((z) => Math.min(150, z + 10))}><Plus size={13} /></button>
        <span className="mono" style={{ minWidth: 38, textAlign: 'right' }}>{zoom}%</span>
        <button title="重置缩放" onClick={() => setZoom(72)}><RotateCcw size={12} /></button>
      </div>
    </div>
  </div>
}
