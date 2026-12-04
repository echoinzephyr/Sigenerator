import { ArrowRight, Plus, RotateCcw, Search, X } from 'lucide-react'
import { useState } from 'react'
import { pictograms } from '../../assets/pictograms'
import { directionLabels } from '../../standards/arrows'
import { GB_CATEGORIES, GB_SPEED_IDS, GB_SPEED_SPECS, type GbCategory } from '../../standards/gb5768Spec'
import { directions, type Direction } from '../../types/document'
import { StudioViewport } from '../components/StudioViewport'
import { gbSignDefaults, type GbSignDoc } from '../types/studio'
import { findGbSigns, gbCatalog, gbCatalogById, gbServiceFacilities, type GbCatalogEntry } from './gbCatalog'
import { getGbSignDimensions } from './gbLayout'
import { GbSignSvg } from './GbSignSvg'

type GbEdit = (mutate: (doc: GbSignDoc) => void) => void

const auxiliaryEntries = gbCatalog.filter((entry) => entry.category === 'auxiliary')
const valueLabels = {
  speed: '速度（km/h）', minimum: '最低速度（km/h）', width: '宽度（m）', height: '高度（m）',
  axle: '轴重（t）', weight: '质量（t）', slope: '坡度（%）', distance: '距离', occupancy: '最低载客人数',
}

function DirectionSelect({ value, onChange, label }: { value: Direction; onChange: (direction: Direction) => void; label: string }) {
  return <select aria-label={label} value={value} onChange={(event) => onChange(event.target.value as Direction)}>
    {directions.map((dir) => <option value={dir} key={dir}>{directionLabels[dir]}</option>)}
  </select>
}

function TextField({ label, value, change, multiline = false }: {
  label: string; value: string; change: (value: string) => void; multiline?: boolean
}) {
  return <label className="field"><span>{label}</span>
    {multiline ? <textarea value={value} rows={3} maxLength={160} onChange={(event) => change(event.target.value)} />
      : <input value={value} maxLength={160} onChange={(event) => change(event.target.value)} />}
  </label>
}

function GbAuxiliaryFields({ doc, edit }: { doc: GbSignDoc; edit: GbEdit }) {
  const auxiliary = doc.auxiliary
  if (!auxiliary) return null
  const entry = gbCatalogById.get(auxiliary.entryId)!
  return <fieldset className="gb-fields">
    <legend>下挂辅助牌</legend>
    <label className="field"><span>版式</span>
      <select value={auxiliary.entryId} onChange={(event) => {
        const selected = gbCatalogById.get(event.target.value)!
        edit((draft) => { draft.auxiliary = { entryId: selected.id, text: selected.text ?? '', direction: selected.direction ?? 'right' } })
      }}>
        {auxiliaryEntries.map((item) => <option key={item.id} value={item.id}>{item.code} · {item.name}</option>)}
      </select>
    </label>
    {!entry.symbol && <TextField label="说明" value={auxiliary.text} multiline change={(value) => edit((draft) => {
      if (draft.auxiliary) draft.auxiliary.text = value
    })} />}
    {entry.direction && <label className="field"><span>箭头方向</span>
      <DirectionSelect value={auxiliary.direction} label="辅助牌箭头方向" onChange={(value) => edit((draft) => {
        if (draft.auxiliary) draft.auxiliary.direction = value
      })} />
    </label>}
    <button type="button" className="action" onClick={() => edit((draft) => { delete draft.auxiliary })}><X size={13} /> 移除辅助牌</button>
  </fieldset>
}

function GbInspector({ doc, entry, edit }: { doc: GbSignDoc; entry: GbCatalogEntry; edit: GbEdit }) {
  const { layout, category } = entry
  const patch = (partial: Partial<GbSignDoc>) => edit((draft) => Object.assign(draft, partial))
  const destinations = ['distance', 'stack', 'junction', 'entrance'].includes(layout)
  const rowMax = layout === 'junction' ? 3 : layout === 'stack' && category === 'expressway' ? 2 : 5
  const hasRows = destinations && layout !== 'entrance'
  const hasText = entry.text !== undefined || ['notice', 'text', 'street', 'vertical', 'boundary', 'toll', 'service', 'start-end', 'exit'].includes(layout)
  const palettes: { value: GbSignDoc['palette']; label: string }[] = [{ value: 'standard', label: '标准配色' }]
  if (category === 'road-guide' || category === 'expressway') palettes.push({ value: 'blue', label: '一般道路蓝' }, { value: 'green', label: '快速路绿' })
  if (category === 'warning' && entry.variant !== 'black' && ['triangle', 'slope'].includes(layout)) {
    palettes.push({ value: 'yellow', label: '警告黄' })
    if (['warning-10', 'warning-11', 'warning-12'].includes(entry.id)) palettes.push({ value: 'fluorescent', label: '荧光黄绿' })
    if (entry.id === 'warning-36') palettes.push({ value: 'orange', label: '施工橙' })
    if (entry.id === 'warning-37') palettes.push({ value: 'pink', label: '事故管理粉' })
  }
  if (entry.variant === 'school') palettes.push({ value: 'fluorescent', label: '荧光黄绿' })
  return <aside className="gb-inspector">
    <header className="gb-inspector-heading">
      <div className="gb-entry-code mono">{entry.code}{entry.alias && <span> / {entry.alias}</span>}</div>
      <h2>{entry.name}</h2>
      {entry.reference && <small>{entry.reference}</small>}
    </header>
    <fieldset className="gb-fields">
      <legend>标志内容</legend>
      {hasText && <TextField label="文字" value={doc.text} multiline={['notice', 'auxiliary', 'boundary', 'text'].includes(layout)}
        change={(text) => patch({ text })} />}
      {(entry.english !== undefined || (hasText && ['text', 'facility', 'street', 'exit', 'service', 'toll'].includes(layout))) &&
        <TextField label="拼音 / 英文" value={doc.english} change={(english) => patch({ english })} />}
      {(entry.route !== undefined || ['shield', 'post', 'entrance'].includes(layout) || entry.variant === 'house-numbers') &&
        <TextField label={entry.variant === 'house-numbers' ? '起端门牌号' : '道路编号'} value={doc.route} change={(route) => patch({ route })} />}
      {(['exit', 'exit-tab', 'hectometer'].includes(layout) || entry.variant === 'house-numbers') &&
        <TextField label={layout === 'hectometer' ? '公里数' : entry.variant === 'house-numbers' ? '末端门牌号' : '出口编号'}
          value={doc.exit} change={(exit) => patch({ exit })} />}
      {(entry.value || layout === 'post' || layout === 'hectometer' || entry.id === 'mandatory-30') &&
        <TextField label={layout === 'post' ? '公里数' : layout === 'hectometer' ? '百米数' : entry.value ? valueLabels[entry.value] : '最低载客人数'}
          value={doc.value} change={(value) => patch({ value })} />}
      {entry.direction && <label className="field"><span>箭头方向</span>
        <DirectionSelect value={doc.direction} label="主牌箭头方向" onChange={(direction) => patch({ direction })} />
      </label>}
      {entry.symbol && ['triangle', 'prohibited', 'mandatory', 'facility', 'notice'].includes(layout)
        && !entry.mark && !['traffic-light', 'rail-gate', 'crosswalk'].includes(entry.variant ?? '') &&
        <label className="field"><span>图形</span>
          <select value={doc.symbol ?? ''} onChange={(event) => patch({ symbol: event.target.value || undefined })}>
            <option value="">标准图形</option>
            {pictograms.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
          </select>
        </label>}
      {palettes.length > 1 && <label className="field"><span>底色</span>
        <select value={doc.palette} onChange={(event) => patch({ palette: event.target.value as GbSignDoc['palette'] })}>
          {palettes.map(({ value, label }) => <option value={value} key={value}>{label}</option>)}
        </select>
      </label>}
      {layout === 'notice' && <div className="gb-color-row">
        <label>边框色 <input type="color" value={doc.frameColor ?? '#171717'} onChange={(event) => patch({ frameColor: event.target.value })} /></label>
        {doc.frameColor && <button type="button" className="action" onClick={() => edit((draft) => { delete draft.frameColor })}>恢复标准</button>}
      </div>}
      {layout === 'notice' && <label className="field"><span>提示文字示例</span>
        <select value="" onChange={(event) => patch({ text: event.target.value })}>
          <option value="" disabled>选用提示文字</option>
          {['严禁超速', '隧道开灯', '长下坡检查刹车', '货车靠右行驶', '雨雪雾天减速', 'ETC 提示'].map((item) =>
            <option value={item} key={item}>{item}</option>)}
        </select>
      </label>}
      {!hasText && !entry.route && !entry.direction && !entry.value && !entry.symbol && !destinations &&
        !['exit-tab', 'gantry', 'post', 'hectometer', 'shield'].includes(layout) && <small className="muted">固定版式</small>}
    </fieldset>

    {destinations && <fieldset className="gb-fields"><legend>目的地</legend>
      {doc.rows.slice(0, layout === 'entrance' ? (entry.variant === 'two' ? 2 : 1) : rowMax).map((row, index) =>
        <div className="gb-repeat-row" key={index}>
          <TextField label={`地点 ${index + 1}`} value={row.name} change={(value) => edit((draft) => { draft.rows[index].name = value })} />
          {(layout === 'distance' || layout === 'stack') && <TextField label="距离" value={row.distance} change={(value) => edit((draft) => { draft.rows[index].distance = value })} />}
          {layout === 'stack' && <DirectionSelect value={row.direction} label={`地点 ${index + 1} 方向`} onChange={(value) => edit((draft) => { draft.rows[index].direction = value })} />}
          {hasRows && doc.rows.length > 2 && rowMax > 2 && <button type="button" className="action" title="删除目的地"
            aria-label={`删除地点 ${index + 1}`} onClick={() => edit((draft) => { draft.rows.splice(index, 1) })}><X size={13} /></button>}
        </div>)}
      {hasRows && doc.rows.length < rowMax && <button type="button" className="action" onClick={() => edit((draft) => {
        draft.rows.push({ name: '新地点', distance: '20 km', direction: 'up' })
      })}><Plus size={14} /> 添加地点</button>}
    </fieldset>}

    {layout === 'gantry' && <fieldset className="gb-fields"><legend>车道</legend>
      {doc.lanes.map((lane, index) =>
        <div className="gb-repeat-row" key={index}>
          <TextField label={`车道 ${index + 1} 目的地`} value={lane.name} change={(value) => edit((draft) => { draft.lanes[index].name = value })} />
          <TextField label="限速" value={lane.value} change={(value) => edit((draft) => { draft.lanes[index].value = value })} />
          <DirectionSelect value={lane.direction} label={`车道 ${index + 1} 方向`} onChange={(value) => edit((draft) => { draft.lanes[index].direction = value })} />
          {doc.lanes.length > 2 && <button type="button" className="action" aria-label={`删除车道 ${index + 1}`}
            onClick={() => edit((draft) => { draft.lanes.splice(index, 1) })}><X size={13} /></button>}
        </div>)}
      {doc.lanes.length < 5 && <button type="button" className="action" onClick={() => edit((draft) => {
        draft.lanes.push({ name: '新车道', value: '80', direction: 'down' })
      })}><Plus size={14} /> 添加车道</button>}
    </fieldset>}

    {layout === 'service' && <fieldset className="gb-fields"><legend>服务设施</legend>
      <div className="gb-facilities">
        {gbServiceFacilities.map((item) => <label className="wizard-check" key={item.id}>
          <input type="checkbox" checked={doc.facilities.includes(item.id)} onChange={(event) => {
            const checked = event.target.checked
            edit((draft) => {
              draft.facilities = checked ? [...draft.facilities, item.id] : draft.facilities.filter((id) => id !== item.id)
            })
          }} />{item.name}
        </label>)}
      </div>
    </fieldset>}
    <GbAuxiliaryFields doc={doc} edit={edit} />
  </aside>
}

export function GbSignEditor({ doc, onChange, onConvertToFreeboard }: {
  doc: GbSignDoc; onChange: GbEdit; onConvertToFreeboard: (doc: GbSignDoc) => void
}) {
  const entry = gbCatalogById.get(doc.entryId)!
  const [category, setCategory] = useState<GbCategory>(entry.category)
  const [query, setQuery] = useState('')
  const [newOnly, setNewOnly] = useState(false)
  const [zoom, setZoom] = useState(100)
  const m = getGbSignDimensions(doc)
  const searching = Boolean(query.trim()) || newOnly
  const matches = findGbSigns(query, searching ? undefined : category, newOnly)
  const select = (item: GbCatalogEntry) => {
    if (item.id === doc.entryId) return
    setCategory(item.category)
    onChange((draft) => {
      Object.assign(draft, gbSignDefaults(item), { name: item.name })
      delete draft.symbol
      delete draft.frameColor
    })
  }
  return <main className="studio-designer gb-editor">
    <div className="gb-toolbar">
      <div className="gb-tabs" aria-label="国标标志分类">
        {GB_CATEGORIES.map((item) => <button type="button" key={item.id}
          aria-pressed={!searching && category === item.id}
          onClick={() => { setCategory(item.id); setQuery(''); setNewOnly(false) }}>{item.name}</button>)}
      </div>
      <div className="gb-spec-controls">
        <label className="gb-speed">设计速度
          <select value={doc.speed} onChange={(event) => {
            const speed = event.target.value as GbSignDoc['speed']
            onChange((draft) => { draft.speed = speed })
          }}>
            {GB_SPEED_IDS.map((id) => <option value={id} key={id}>{GB_SPEED_SPECS[id].label} km/h</option>)}
          </select>
        </label>
        <output className="gb-metrics mono" aria-label="标志物理尺寸" title={`h ${m.h} mm · c ${m.c} mm · b ${m.b} mm · R ${m.R} mm`}>
          {m.widthMm} × {m.heightMm} mm
        </output>
        <label className="wizard-check"><input type="checkbox" checked={doc.dimensions} onChange={(event) => {
          const value = event.target.checked
          onChange((draft) => { draft.dimensions = value })
        }} /> 工程尺寸</label>
        <button type="button" className="action primary gb-convert" onClick={() => onConvertToFreeboard(doc)}>转入自由画布 <ArrowRight size={14} /></button>
      </div>
    </div>

    <div className="gb-workspace">
      <aside className="gb-catalog">
        <div className="gb-search">
          <label className="search-field"><Search size={14} /><input type="search" aria-label="搜索国标目录" placeholder="编号、名称或 2022"
            value={query} onChange={(event) => setQuery(event.target.value)} /></label>
          <label className="wizard-check"><input type="checkbox" checked={newOnly} onChange={(event) => setNewOnly(event.target.checked)} /> 仅看 2022 新增</label>
        </div>
        <div className="gb-results">
          {GB_CATEGORIES.map((group) => {
            const entries = matches.filter((item) => item.category === group.id)
            if (!entries.length) return null
            return <section key={group.id}>
              <h2>{group.name} <span className="mono">{entries.length}</span></h2>
              {entries.map((item) => <button type="button" key={item.id} aria-pressed={item.id === doc.entryId}
                onClick={() => select(item)}>
                <span className="gb-entry-code mono">{item.code}</span>
                <span>{item.name}</span>
                {item.is2022New && <span className="gb-new">2022</span>}
              </button>)}
            </section>
          })}
          {!matches.length && <p className="gb-empty">没有匹配的标志</p>}
        </div>
      </aside>

      <StudioViewport boardWidth={m.width} boardHeight={m.height} zoom={zoom} onZoomChange={setZoom}
        topOverlay={<div className="studio-canvas-float-top gb-canvas-tools">
          <button type="button" className="action" onClick={() => onChange((draft) => {
            Object.assign(draft, gbSignDefaults(entry), {
              speed: entry.category === 'expressway' ? '100-120' : '40-70', dimensions: false,
            })
            delete draft.auxiliary
            delete draft.symbol
            delete draft.frameColor
          })}><RotateCcw size={13} /> 重置默认</button>
          {entry.category !== 'auxiliary' && !doc.auxiliary && <button type="button" className="action"
            onClick={() => onChange((draft) => { draft.auxiliary = { entryId: 'auxiliary-12', text: '200 m', direction: 'right' } })}>
            <Plus size={13} /> 附加辅助牌
          </button>}
        </div>}>
        <GbSignSvg doc={doc} />
      </StudioViewport>

      <GbInspector key={entry.id} doc={doc} entry={entry} edit={onChange} />
    </div>
  </main>
}
