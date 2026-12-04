import {
  AlignCenterHorizontal, AlignCenterVertical, AlignEndHorizontal, AlignEndVertical,
  AlignHorizontalSpaceAround, AlignStartHorizontal, AlignStartVertical, AlignVerticalSpaceAround,
  Check, Eye, EyeOff, Group, Layers, Lock, SlidersHorizontal, Ungroup, Unlock,
} from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import type { SystemFontInfo } from '../../assets/fonts'
import { pictograms } from '../../assets/pictograms'
import { patterns } from '../../standards/minecraft/patterns'
import { detachTemplate, setTemplateParameter, templatesById } from '../../standards/registry'
import { useWorkspace } from '../../store/workspaceStore'
import {
  badgeKindLabels, badgeKinds, resolutionSchema, standardNames, textureLabels, textureNames,
  type BadgeKind, type Direction, type SceneNode, type SignDocument,
} from '../../types/document'
import { boundsOf } from '../../utils/snapEngine'
import { ColorPickerPopover } from '../ui/ColorPickerPopover'
import { DirectionPicker } from '../ui/DirectionPicker'
import { FontPicker } from '../ui/FontPicker'
import { applyMcText } from './layers'

export function TextField({ label, value, multiline = false, onChange }: {
  label: string; value: string; multiline?: boolean; onChange: (value: string) => void
}) {
  return <label className="field"><span>{label}</span>
    {multiline ? (
      <textarea rows={2} value={value} onFocus={() => useWorkspace.getState().begin()} onBlur={() => useWorkspace.getState().commit()}
        onChange={(event) => onChange(event.target.value)} />
    ) : (
      <input value={value} onFocus={() => useWorkspace.getState().begin()} onBlur={() => useWorkspace.getState().commit()}
        onChange={(event) => onChange(event.target.value)} />
    )}
  </label>
}

export function NumberField({ label, value, unit, onChange, min = -16384, max = 16384, decimals = 1 }:
  { label: string; value: number; unit?: string; onChange: (value: number) => void; min?: number; max?: number; decimals?: number }) {
  const display = (num: number) => String(Number(num.toFixed(decimals)))
  const [draft, setDraft] = useState(display(value))
  useEffect(() => setDraft(display(value)), [value, decimals])
  const commit = () => {
    const parsed = draft.trim() === '' ? NaN : Number(draft)
    if (Number.isFinite(parsed)) {
      const next = Number(Math.min(max, Math.max(min, parsed)).toFixed(decimals))
      setDraft(display(next))
      if (next !== value) onChange(next)
    } else setDraft(display(value))
  }
  return <label className="field"><span>{label}</span><span className="number-field">
    <input type="number" value={draft} min={min} max={max} step={decimals === 0 ? 1 : .1}
      onChange={(event) => setDraft(event.target.value)} onBlur={commit} onKeyDown={(event) => {
        if (event.key === 'Enter') event.currentTarget.blur()
      }} />
    {unit && <span className="unit">{unit}</span>}
  </span></label>
}

function Section({ title, children, open = true }: { title: string; children: ReactNode; open?: boolean }) {
  return <details className="inspector-section" open={open}>
    <summary>{title}</summary>
    <div className="section-fields">{children}</div>
  </details>
}

function MultiAlignBar({ ids }: { ids: string[] }) {
  const edit = useWorkspace.getState().edit
  const set = new Set(ids)

  function align(mode: 'left' | 'center-h' | 'right' | 'top' | 'center-v' | 'bottom' | 'dist-h' | 'dist-v') {
    edit((draft) => {
      const nodes = draft.nodes.filter((item) => set.has(item.id) && !item.locked)
      if (nodes.length < 2) return
      const box = boundsOf(nodes)
      if (mode === 'left') for (const n of nodes) n.x = box.x
      else if (mode === 'right') for (const n of nodes) n.x = box.x + box.width - n.width
      else if (mode === 'center-h') for (const n of nodes) n.x = box.x + (box.width - n.width) / 2
      else if (mode === 'top') for (const n of nodes) n.y = box.y
      else if (mode === 'bottom') for (const n of nodes) n.y = box.y + box.height - n.height
      else if (mode === 'center-v') for (const n of nodes) n.y = box.y + (box.height - n.height) / 2
      else if (mode === 'dist-h' && nodes.length >= 3) {
        const sorted = [...nodes].sort((a, b) => a.x - b.x)
        const total = sorted.reduce((sum, n) => sum + n.width, 0)
        const gap = (box.width - total) / (sorted.length - 1)
        let cursor = box.x
        for (const n of sorted) { n.x = cursor; cursor += n.width + gap }
      } else if (mode === 'dist-v' && nodes.length >= 3) {
        const sorted = [...nodes].sort((a, b) => a.y - b.y)
        const total = sorted.reduce((sum, n) => sum + n.height, 0)
        const gap = (box.height - total) / (sorted.length - 1)
        let cursor = box.y
        for (const n of sorted) { n.y = cursor; cursor += n.height + gap }
      }
    })
  }

  return <Section title={`对齐与分布 (${ids.length} 个图层)`}>
    <div className="align-bar">
      <button title="左对齐" aria-label="左对齐" onClick={() => align('left')}><AlignStartVertical size={14} /></button>
      <button title="水平居中" aria-label="水平居中" onClick={() => align('center-h')}><AlignCenterVertical size={14} /></button>
      <button title="右对齐" aria-label="右对齐" onClick={() => align('right')}><AlignEndVertical size={14} /></button>
      <button title="顶对齐" aria-label="顶对齐" onClick={() => align('top')}><AlignStartHorizontal size={14} /></button>
      <button title="垂直居中" aria-label="垂直居中" onClick={() => align('center-v')}><AlignCenterHorizontal size={14} /></button>
      <button title="底对齐" aria-label="底对齐" onClick={() => align('bottom')}><AlignEndHorizontal size={14} /></button>
    </div>
    <div className="segmented">
      <button title="水平等距分布" onClick={() => align('dist-h')}><AlignHorizontalSpaceAround size={14} /></button>
      <button title="垂直等距分布" onClick={() => align('dist-v')}><AlignVerticalSpaceAround size={14} /></button>
      <button title="编组 (Ctrl+G)" onClick={() => edit((draft) => {
        const groupId = crypto.randomUUID()
        for (const n of draft.nodes) if (set.has(n.id) && !n.locked) n.groupId = groupId
      })}><Group size={14} /></button>
      <button title="取消编组 (Ctrl+Shift+G)" onClick={() => edit((draft) => {
        for (const n of draft.nodes) if (set.has(n.id) && !n.locked) n.groupId = undefined
      })}><Ungroup size={14} /></button>
    </div>
  </Section>
}

function BoardInspector({ doc }: { doc: SignDocument }) {
  const edit = useWorkspace.getState().edit
  const board = (patch: Partial<SignDocument['boardStyle']>) => edit((draft) => { Object.assign(draft.boardStyle, patch) })
  return <Section title="画板设置">
    <TextField label="项目名称" value={doc.name} onChange={(name) => { if (name.trim()) edit((draft) => { draft.name = name }) }} />
    {doc.canvasMode === 'minecraft' ? <>
      <div className="fields-grid">
        <NumberField label="横向方块" value={doc.blocksWidth} unit="blk" min={1} max={16} decimals={0}
          onChange={(value) => edit((draft) => { draft.blocksWidth = value })} />
        <NumberField label="纵向方块" value={doc.blocksHeight} unit="blk" min={1} max={16} decimals={0}
          onChange={(value) => edit((draft) => { draft.blocksHeight = value })} />
      </div>
      <label className="field">每方块分辨率
        <select value={doc.pixelsPerBlock} onChange={(event) => {
          const result = resolutionSchema.safeParse(Number(event.target.value))
          if (result.success) edit((draft) => { draft.pixelsPerBlock = result.data })
        }}>{[64, 128, 256, 512].map((option) => <option key={option} value={option}>{option} px</option>)}</select>
      </label>
    </> : <div className="fields-grid">
      <NumberField label="宽度" unit="px" value={doc.width} min={1} decimals={0} onChange={(value) => edit((draft) => { draft.width = value })} />
      <NumberField label="高度" unit="px" value={doc.height} min={1} decimals={0} onChange={(value) => edit((draft) => { draft.height = value })} />
    </div>}
    <div className="fields-grid">
      <ColorPickerPopover label="底板颜色" value={doc.boardStyle.color} allowTransparent onChange={(color) => board({ color })} />
      <NumberField label="圆角" unit="px" min={0} value={doc.boardStyle.radius} onChange={(radius) => board({ radius })} />
    </div>
    <label className="field">衬边样式
      <select value={doc.boardStyle.border} onChange={(event) => board({ border: event.target.value as SignDocument['boardStyle']['border'] })}>
        <option value="none">无衬边</option><option value="single">单线白边</option><option value="double">国标双线白边</option>
      </select>
    </label>
    {doc.boardStyle.border !== 'none' && <ColorPickerPopover label="衬边颜色" value={doc.boardStyle.borderColor} onChange={(borderColor) => board({ borderColor })} />}
    <label className="field">方块材质贴图
      <select value={doc.boardStyle.texture ?? ''} onChange={(event) => board({ texture: textureNames.find((name) => name === event.target.value) })}>
        <option value="">无贴图</option>
        {textureNames.map((key) => <option key={key} value={key}>{textureLabels[key]}</option>)}
      </select>
    </label>
    <label className="check-field"><input type="checkbox" checked={!!doc.boardStyle.mosaic} onChange={(event) => board({ mosaic: event.target.checked })} /> MTR 纸皮石马赛克底纹</label>
  </Section>
}

interface InspectorProps { doc: SignDocument; selection: string[]; fonts: SystemFontInfo[]; notify: (message: string) => void }

export function RightInspector({ doc, selection, fonts, notify }: InspectorProps) {
  const store = useWorkspace.getState
  const binding = doc.templateBinding
  const template = binding?.lockedLayout ? templatesById.get(binding.templateId) : undefined
  const node = doc.nodes.find((item) => item.id === selection.at(-1))
  const editableIds = doc.nodes.filter((item) => selection.includes(item.id) && !item.locked).map((item) => item.id)
  const showTemplate = template && (!node || node.locked)
  const edit = store().edit
  const patch = (change: Partial<SceneNode>) => edit((draft) => {
    const current = draft.nodes.find((item) => item.id === node?.id)
    if (current && !current.locked) Object.assign(current, change)
  })
  const setFlag = (flag: 'visible' | 'locked') => edit((draft) => {
    const current = draft.nodes.find((item) => item.id === node?.id)
    if (current) current[flag] = !current[flag]
  })
  const [mcText, setMcText] = useState('')
  useEffect(() => setMcText(''), [node?.id])

  return <aside className="inspector">
    <header className="pane-header"><span>属性面板</span><SlidersHorizontal size={15} /></header>
    <div className="inspector-scroll">
      {editableIds.length >= 2 && <MultiAlignBar ids={editableIds} />}

      {showTemplate && binding && <Section title={template.name}>
        <div className="template-state"><Check size={13} /> 参数化规范布局 · 填表自动排版</div>
        {template.fields.map(({ key, label, value, options }) => {
          const parameter = binding.params[key] ?? value
          const update = (next: string | boolean) => edit((draft) => setTemplateParameter(draft, key, next))
          if (typeof value === 'boolean') return <label className="check-field" key={key}><input type="checkbox" checked={parameter === true} onChange={(event) => update(event.target.checked)} /> {label}</label>
          if (key === 'direction' || key.startsWith('lane')) {
            return <DirectionPicker key={key} label={label} value={String(parameter) as Direction} style={template.standard} onChange={update} />
          }
          if (options) return <label className="field" key={key}><span>{label}</span>
            <select value={String(parameter)} onChange={(event) => update(event.target.value)}>
              {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>
          return <TextField key={key} label={label} value={String(parameter)} onChange={update} />
        })}
        <button className="action detach" onClick={() => edit(detachTemplate)}><Layers size={14} /> 拆解为自由图层</button>
      </Section>}

      {node && !showTemplate && <Section title={selection.length > 1 ? '已选中 ' + selection.length + ' 个图层' : node.name}>
        <div className="segmented">
          <button aria-label={node.visible ? '隐藏图层' : '显示图层'} title="显示 / 隐藏" onClick={() => setFlag('visible')}>{node.visible ? <Eye /> : <EyeOff />}</button>
          <button aria-label={node.locked ? '解锁图层' : '锁定图层'} title="锁定 / 解锁" onClick={() => setFlag('locked')}>{node.locked ? <Lock /> : <Unlock />}</button>
        </div>
        <fieldset disabled={node.locked}>
          <TextField label="图层名称" value={node.name} onChange={(name) => patch({ name })} />
          <div className="fields-grid">
            <NumberField label="位置 X" value={node.x} unit="px" onChange={(x) => patch({ x })} />
            <NumberField label="位置 Y" value={node.y} unit="px" onChange={(y) => patch({ y })} />
            <NumberField label="宽度" value={node.width} min={1} unit="px" onChange={(width) => patch({ width })} />
            <NumberField label="高度" value={node.height} min={1} unit="px" onChange={(height) => patch({ height })} />
            <NumberField label="旋转" value={node.rotation} unit="°" onChange={(rotation) => patch({ rotation })} />
            <NumberField label="不透明度" value={node.opacity * 100} unit="%" min={0} max={100} onChange={(value) => patch({ opacity: value / 100 })} />
          </div>
          {'color' in node && <ColorPickerPopover label="前景颜色" value={node.color} onChange={(color) => patch({ color })} />}

          {node.type === 'text' && <>
            <TextField label="文本内容 (支持换行)" multiline value={node.content} onChange={(content) => patch({ content, runs: undefined })} />
            <TextField label="第二语言" value={node.secondary ?? ''} onChange={(secondary) => patch({ secondary })} />
            <TextField label="日文振假名 (Ruby)" value={node.ruby ?? ''} onChange={(ruby) => patch({ ruby })} />
            <FontPicker value={node.font} fonts={fonts} onChange={(font) => patch({ font })} />
            <div className="fields-grid">
              <NumberField label="字号" value={node.fontSize} min={1} unit="px" onChange={(fontSize) => patch({ fontSize })} />
              <label className="field"><span>对齐</span>
                <select value={node.align} onChange={(event) => patch({ align: event.target.value as typeof node.align })}>
                  <option value="left">左对齐</option><option value="center">居中</option><option value="right">右对齐</option>
                </select>
              </label>
              <NumberField label="字距" value={node.letterSpacing ?? 0} unit="px" onChange={(letterSpacing) => patch({ letterSpacing })} />
              <NumberField label="行高" value={node.lineHeight ?? 1.16} min={.1} max={10} decimals={2} onChange={(lineHeight) => patch({ lineHeight })} />
            </div>
            <div className="segmented">
              {([['bold', '粗体', 'B'], ['italic', '斜体', 'I'], ['underline', '下划线', 'U'],
                ['strikethrough', '删除线', 'S'], ['shadow', '阴影', '◩'], ['vertical', '竖排', '竖']] as const).map(([flag, label, symbol]) =>
                <button key={flag} aria-label={label} aria-pressed={Boolean(node[flag])} title={label} className={node[flag] ? 'active' : ''}
                  onClick={() => patch({ [flag]: !node[flag] })}>{symbol}</button>)}
            </div>
            <label className="field"><span>文字描边</span>
              <select value={node.outline === undefined ? 'none' : node.outline === 'auto' ? 'auto' : 'custom'}
                onChange={(event) => {
                  const val = event.target.value
                  patch({ outline: val === 'none' ? undefined : val === 'auto' ? 'auto' : '#171717' })
                }}>
                <option value="none">无描边</option>
                <option value="auto">自动反色描边</option>
                <option value="custom">自定义颜色</option>
              </select>
            </label>
            {node.outline && node.outline !== 'auto' && <ColorPickerPopover label="描边颜色" value={node.outline} onChange={(outline) => patch({ outline })} />}
            <label className="field"><span>Minecraft 指令</span>
              <input value={mcText} placeholder="-json / -rect / -pattern / -texture" onChange={(event) => setMcText(event.target.value)} onKeyDown={(event) => {
                if (event.key !== 'Enter' || !mcText.trim()) return
                try {
                  const result = applyMcText(node, mcText)
                  edit((draft) => { const index = draft.nodes.findIndex((item) => item.id === node.id); if (index !== -1) draft.nodes[index] = result })
                  setMcText('')
                } catch (error) { notify(error instanceof Error ? error.message : String(error)) }
              }} />
            </label>
          </>}

          {node.type === 'arrow' && <>
            <DirectionPicker value={node.direction} style={node.style} onChange={(direction) => patch({ direction })} />
            <label className="field"><span>箭头规范风格</span>
              <select value={node.style} onChange={(event) => patch({ style: event.target.value as typeof node.style })}>
                {Object.entries(standardNames).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
              </select>
            </label>
          </>}

          {node.type === 'shape' && <>
            <label className="field"><span>形状</span>
              <select value={node.kind} onChange={(event) => patch({ kind: event.target.value as typeof node.kind })}>
                <option value="rect">矩形</option><option value="double-border">国标双白边牌面</option>
                <option value="ellipse">圆 / 椭圆</option><option value="line">线条</option>
                <option value="triangle">正三角形 (警告)</option><option value="inverted-triangle">倒三角形 (让行)</option>
                <option value="octagon">正八边形 (停)</option>
                {node.path && <option value="path">矢量路径</option>}
              </select>
            </label>
            <div className="fields-grid">
              <NumberField label="圆角" value={node.radius ?? 0} min={0} unit="px" onChange={(radius) => patch({ radius })} />
              <NumberField label="描边宽" value={node.strokeWidth ?? 0} min={0} unit="px" onChange={(strokeWidth) => patch({ strokeWidth })} />
            </div>
            <ColorPickerPopover label="描边颜色" value={node.stroke ?? 'transparent'} allowTransparent
              onChange={(stroke) => patch({ stroke: stroke === 'transparent' ? undefined : stroke })} />
          </>}

          {node.type === 'badge' && <>
            <label className="field"><span>徽章规范类型</span>
              <select value={node.kind} onChange={(event) => patch({ kind: event.target.value as BadgeKind })}>
                {badgeKinds.map((kind) => <option key={kind} value={kind}>{badgeKindLabels[kind]}</option>)}
              </select>
            </label>
            <TextField label="主文本 / 编号" value={node.label} onChange={(label) => patch({ label })} />
            <TextField label="辅助文本 (如 国家高速 / 号线 / 01)" value={node.detail ?? ''} onChange={(detail) => patch({ detail })} />
            {node.kind === 'jr-station-code' && <TextField label="三字母站码" value={node.threeLetter ?? ''}
              onChange={(threeLetter) => patch({ threeLetter: threeLetter.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3) })} />}
            <div className="fields-grid">
              <ColorPickerPopover label="背景颜色" value={node.background} onChange={(background) => patch({ background })} />
              <ColorPickerPopover label="顶条 / 强调色" value={node.accent ?? '#d6000f'} onChange={(accent) => patch({ accent })} />
            </div>
          </>}

          {node.type === 'station-strip' && <>
            <label className="field"><span>站点条样式</span>
              <select value={node.variant ?? 'metro'} onChange={(event) => patch({ variant: event.target.value as 'metro' | 'jr-band' })}>
                <option value="metro">上海/城市地铁圆点进度条</option>
                <option value="jr-band">JR 东日本横贯色带</option>
              </select>
            </label>
            <TextField label="前一站" value={node.previous} onChange={(previous) => patch({ previous })} />
            {node.variant === 'jr-band' && <TextField label="前一站罗马音" value={node.previousEn ?? ''} onChange={(previousEn) => patch({ previousEn })} />}
            <TextField label="当前站" value={node.current} onChange={(current) => patch({ current })} />
            <TextField label="后一站" value={node.next} onChange={(next) => patch({ next })} />
            {node.variant === 'jr-band' && <TextField label="后一站罗马音" value={node.nextEn ?? ''} onChange={(nextEn) => patch({ nextEn })} />}
            <div className="fields-grid">
              <ColorPickerPopover label="线路主色" value={node.lineColor} onChange={(lineColor) => patch({ lineColor })} />
              {node.variant === 'jr-band' && <ColorPickerPopover label="中心/顶饰色" value={node.accentColor ?? '#008c3c'} onChange={(accentColor) => patch({ accentColor })} />}
            </div>
          </>}

          {node.type === 'pictogram' && <>
            <label className="field"><span>标准象形符号</span>
              <select value={node.symbol} onChange={(event) => patch({ symbol: event.target.value })}>
                {pictograms.map((icon) => <option key={icon.id} value={icon.id}>{icon.name}</option>)}
              </select>
            </label>
            <label className="field"><span>外框容器</span>
              <select value={node.frame} onChange={(event) => patch({ frame: event.target.value as typeof node.frame })}>
                <option value="none">无外框</option><option value="square">圆角方框</option><option value="circle">圆形底框</option>
              </select>
            </label>
            {node.frame !== 'none' && <ColorPickerPopover label="外框背景色" value={node.background ?? '#000000'} onChange={(background) => patch({ background })} />}
          </>}

          {node.type === 'mc-pattern' && <label className="field"><span>像素图案</span>
            <select value={node.pattern} onChange={(event) => patch({ pattern: event.target.value })}>
              {patterns.map(({ name }) => <option key={name}>{name}</option>)}
            </select>
          </label>}
        </fieldset>
      </Section>}

      <BoardInspector doc={doc} />
    </div>
  </aside>
}
