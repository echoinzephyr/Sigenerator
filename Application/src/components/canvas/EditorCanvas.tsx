import { Crosshair, Grid2X2, Hand, Layers, Maximize, Minus, Plus } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type RefObject } from 'react'
import { SignSvgRenderer, nodeRotation } from '../../renderer/SignSvgRenderer'
import { rasterize } from '../../renderer/exportEngine'
import { detachTemplate } from '../../standards/registry'
import { useSettings } from '../../store/settingsStore'
import { useWorkspace } from '../../store/workspaceStore'
import { canvasSize, resizeBlockEdge, type NodeBounds, type SceneNode, type SignDocument } from '../../types/document'
import { boundsOf, clamp, corners, findSnap, intersects, resizeBox, resizeHandles, rotate, transformBounds, type Guide, type Handle, type Point } from '../../utils/snapEngine'

interface View { zoom: number; x: number; y: number }
interface UserGuide { id: string; axis: 'x' | 'y'; value: number }
const RULER = 24
type Gesture =
  | { type: 'pan'; origin: Point; view: View }
  | { type: 'marquee'; origin: Point; keep: string[] }
  | { type: 'guide'; id: string; axis: 'x' | 'y' }
  | { type: 'move' | 'rotate' | 'resize'; origin: Point; original: SceneNode[]; box: NodeBounds & { rotation?: number }; handle?: Handle }

function Rulers({ width, height, x, y, sx, sy, unit, onStartGuide }: {
  width: number; height: number; x: number; y: number; sx: number; sy: number; unit: string
  onStartGuide: (axis: 'x' | 'y', event: ReactPointerEvent) => void
}) {
  function marks(origin: number, scale: number, end: number, vertical: boolean) {
    const rough = 64 / scale
    const magnitude = 10 ** Math.floor(Math.log10(rough))
    const step = ([1, 2, 5, 10].find((number) => number * magnitude >= rough) ?? 10) * magnitude
    const min = Math.floor((RULER - origin) / (scale * step))
    const max = Math.ceil((end - origin) / (scale * step))
    return Array.from({ length: Math.max(0, max - min + 1) }, (_, index) => {
      const tick = index + min
      const position = origin + tick * step * scale
      const value = Number((tick * step).toFixed(4))
      return <g key={tick}>
        {Array.from({ length: 5 }, (_, division) => {
          const mark = position + division * step * scale / 5
          if (mark < RULER || mark > end) return null
          const length = division === 0 ? 8 : 4
          return <line key={division} x1={vertical ? RULER - length : mark} y1={vertical ? mark : RULER - length}
            x2={vertical ? RULER : mark} y2={vertical ? mark : RULER} />
        })}
        {position >= RULER && position <= end && (vertical
          ? <text transform={'translate(10 ' + (position - 3) + ') rotate(-90)'}>{value}</text>
          : <text x={position + 3} y={11}>{value}</text>)}
      </g>
    })
  }
  return <svg className="rulers" aria-hidden="true" width={width} height={height}>
    <rect x={0} y={0} width={width} height={RULER} className="ruler-hit" onPointerDown={(e) => onStartGuide('y', e)} />
    <rect x={0} y={RULER} width={RULER} height={height - RULER} className="ruler-hit v" onPointerDown={(e) => onStartGuide('x', e)} />
    <path d={'M0 ' + RULER + 'H' + width + ' M' + RULER + ' 0V' + height} />
    {marks(x, sx, width, false)}
    {marks(y, sy, height, true)}
    <text x={5} y={14}>{unit}</text>
  </svg>
}

function PixelCanvasOverlay({ doc, source }: { doc: SignDocument; source: RefObject<SVGSVGElement | null> }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [painted, setPainted] = useState<SignDocument>()
  useEffect(() => {
    let active = true
    const size = canvasSize(doc)
    const cap = Math.min(1, 1536 / Math.max(size.width, size.height))
    const timer = window.setTimeout(async () => {
      try {
        if (!source.current) return
        const canvas = await rasterize(source.current, doc, Math.max(1, Math.round(size.width * cap)), Math.max(1, Math.round(size.height * cap)))
        const target = ref.current
        if (!active || !target) return
        target.width = canvas.width
        target.height = canvas.height
        target.getContext('2d')?.drawImage(canvas, 0, 0)
        setPainted(doc)
      } catch {
        // Keep vector fallback if rasterization fails.
      }
    }, 100)
    return () => { active = false; window.clearTimeout(timer) }
  }, [doc, source])
  return <canvas className={painted === doc ? 'pixel-preview' : 'pixel-preview pending'} ref={ref} aria-hidden="true" />
}

interface CanvasProps {
  doc: SignDocument
  selection: string[]
  svgRef: RefObject<SVGSVGElement | null>
  onDropNode: (data: string, point: Point) => void
  onDuplicate: (nodes: SceneNode[]) => void
}

export function EditorCanvas({ doc, selection, svgRef, onDropNode, onDuplicate }: CanvasProps) {
  const viewport = useRef<HTMLDivElement>(null)
  const interaction = useRef<SVGSVGElement>(null)
  const gesture = useRef<Gesture | null>(null)
  const space = useRef(false)
  const [size, setSize] = useState({ width: 1, height: 1 })
  const [view, setView] = useState<View>({ zoom: 1, x: 0, y: 0 })
  const shouldFit = useRef(true)
  const [guides, setGuides] = useState<Guide[]>([])
  const [userGuides, setUserGuides] = useState<UserGuide[]>([])
  const [marquee, setMarquee] = useState<NodeBounds>()
  const [snap, setSnap] = useState(() => useSettings.getState().settings.snapEnabledByDefault)
  const [grid, setGrid] = useState(true)
  const [hand, setHand] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [readout, setReadout] = useState<{ x: number; y: number; text: string }>()
  const [editingTextId, setEditingTextId] = useState<string>()
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number }>()
  const store = useWorkspace.getState
  const out = canvasSize(doc)
  const sx = out.width / doc.width * view.zoom
  const sy = out.height / doc.height * view.zoom
  const width = out.width * view.zoom
  const height = out.height * view.zoom
  const selected = doc.nodes.filter((node) => selection.includes(node.id) && node.visible)
  const editable = selected.filter((node) => !node.locked)
  const templateLockedHit = Boolean(doc.templateBinding?.lockedLayout && selected.some((node) => node.locked))

  const fitting = () => {
    if (size.width <= RULER || size.height <= RULER) return
    const zoom = clamp(Math.min((size.width - RULER - 96) / out.width, (size.height - RULER - 110) / out.height, 1.15), .1, 16)
    setView({ zoom, x: (size.width + RULER - out.width * zoom) / 2, y: (size.height + RULER - out.height * zoom) / 2 })
  }

  useLayoutEffect(() => {
    const element = viewport.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => setSize({ width: entry.contentRect.width, height: entry.contentRect.height }))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  useLayoutEffect(() => {
    if (shouldFit.current && size.width > RULER && size.height > RULER) {
      fitting()
      shouldFit.current = false
    }
  })
  useEffect(() => { fitting() }, [out.width, out.height])

  useEffect(() => {
    if (!contextMenu) return
    const closeMenu = () => setContextMenu(undefined)
    window.addEventListener('mousedown', closeMenu)
    window.addEventListener('keydown', closeMenu)
    return () => {
      window.removeEventListener('mousedown', closeMenu)
      window.removeEventListener('keydown', closeMenu)
    }
  }, [contextMenu])

  function zoomAt(point: Point, zoom: number) {
    zoom = clamp(zoom, .1, 16)
    setView((current) => ({ zoom, x: point.x - (point.x - current.x) * zoom / current.zoom,
      y: point.y - (point.y - current.y) * zoom / current.zoom }))
  }

  useEffect(() => {
    const element = viewport.current
    if (!element) return
    const wheel = (event: WheelEvent) => {
      event.preventDefault()
      const rect = element.getBoundingClientRect()
      zoomAt({ x: event.clientX - rect.left, y: event.clientY - rect.top }, view.zoom * Math.exp(-event.deltaY * .0016))
    }
    const key = (event: KeyboardEvent) => {
      if (event.code === 'Space' && !/^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test((event.target as HTMLElement).tagName)) {
        event.preventDefault()
        space.current = event.type === 'keydown'
      }
      if (event.key === 'Escape' && gesture.current) end(true)
    }
    const blur = () => { space.current = false; if (gesture.current) end(true) }
    element.addEventListener('wheel', wheel, { passive: false })
    window.addEventListener('keydown', key)
    window.addEventListener('keyup', key)
    window.addEventListener('blur', blur)
    return () => {
      element.removeEventListener('wheel', wheel)
      window.removeEventListener('keydown', key)
      window.removeEventListener('keyup', key)
      window.removeEventListener('blur', blur)
    }
  }, [view.zoom])

  function screenPoint(event: { clientX: number; clientY: number }) {
    const rect = viewport.current!.getBoundingClientRect()
    return { x: event.clientX - rect.left, y: event.clientY - rect.top }
  }
  const documentPoint = (point: Point): Point => ({ x: (point.x - view.x) / sx, y: (point.y - view.y) / sy })
  const screen = (point: Point): Point => ({ x: view.x + point.x * sx, y: view.y + point.y * sy })

  function startGuide(axis: 'x' | 'y', event: ReactPointerEvent, existingId?: string) {
    if (event.button !== 0) return
    event.stopPropagation()
    const pt = documentPoint(screenPoint(event))
    const id = existingId ?? crypto.randomUUID()
    if (!existingId) setUserGuides((prev) => [...prev, { id, axis, value: axis === 'x' ? pt.x : pt.y }])
    gesture.current = { type: 'guide', id, axis }
    setDragging(true)
    interaction.current?.setPointerCapture(event.pointerId)
  }

  function start(event: ReactPointerEvent, hit?: SceneNode, resize?: Handle | 'rotate') {
    setContextMenu(undefined)
    if (!event.isPrimary || gesture.current) return
    const point = screenPoint(event)
    if (event.button === 1 || hand || space.current) {
      gesture.current = { type: 'pan', origin: point, view }
    } else if (event.button === 0) {
      if (point.x < RULER || point.y < RULER) return
      const origin = documentPoint(point)
      if (resize && editable.length) {
        const box = editable.length === 1 ? editable[0] : boundsOf(editable)
        gesture.current = { type: resize === 'rotate' ? 'rotate' : 'resize', origin, original: editable, box,
          handle: resize === 'rotate' ? undefined : resize }
        store().begin()
      } else if (hit) {
        const group = hit.groupId ? doc.nodes.filter((node) => node.groupId === hit.groupId && node.visible).map((node) => node.id) : [hit.id]
        const hitSelected = group.every((id) => selection.includes(id))
        const nextIds = event.shiftKey ? hitSelected ? selection.filter((id) => !group.includes(id)) : [...selection, ...group]
          : hitSelected ? selection : group
        store().select(nextIds)
        const original = doc.nodes.filter((node) => nextIds.includes(node.id) && node.visible && !node.locked)
        if (!original.length || !nextIds.includes(hit.id) || hit.locked) return
        gesture.current = { type: 'move', origin, original, box: boundsOf(original) }
        store().begin()
      } else {
        const keep = event.shiftKey ? selection : []
        store().select(keep)
        gesture.current = { type: 'marquee', origin, keep }
      }
    } else return
    setDragging(true)
    event.preventDefault()
    interaction.current?.setPointerCapture(event.pointerId)
  }

  function move(event: ReactPointerEvent<SVGSVGElement>) {
    const active = gesture.current
    if (!active) return
    const point = screenPoint(event)
    if (active.type === 'pan') {
      setView({ ...active.view, x: active.view.x + point.x - active.origin.x, y: active.view.y + point.y - active.origin.y })
      return
    }
    const location = documentPoint(point)
    if (active.type === 'guide') {
      const value = active.axis === 'x' ? location.x : location.y
      setUserGuides((prev) => prev.map((g) => g.id === active.id ? { ...g, value } : g))
      setReadout({ x: point.x + 14, y: point.y + 14, text: `${active.axis.toUpperCase()} ${Math.round(value)} px` })
      return
    }
    const delta = { x: location.x - active.origin.x, y: location.y - active.origin.y }
    if (active.type === 'marquee') {
      const box = { x: Math.min(location.x, active.origin.x), y: Math.min(location.y, active.origin.y), width: Math.abs(delta.x), height: Math.abs(delta.y) }
      setMarquee(box)
      store().select([...new Set([...active.keep, ...doc.nodes.filter((node) => node.visible && intersects(box, boundsOf([node]))).map((node) => node.id)])])
      return
    }
    if (active.type === 'move') {
      const ids = new Set(active.original.map((node) => node.id))
      const prev = active.box
      if (snap && !event.altKey) {
        const stationary = doc.nodes.filter((node) => node.visible && !ids.has(node.id)).map((node) => boundsOf([node]))
        const base = { x: 0, y: 0, width: doc.width, height: doc.height }
        const block = doc.canvasMode === 'minecraft' ? { x: doc.width / doc.blocksWidth, y: doc.height / doc.blocksHeight } : undefined
        const snapped = findSnap({ ...prev, x: prev.x + delta.x, y: prev.y + delta.y }, [base, ...stationary], { x: 6 / sx, y: 6 / sy }, block)
        delta.x += snapped.delta.x
        delta.y += snapped.delta.y
        setGuides(snapped.guides)
      } else setGuides([])
      setReadout({ x: point.x + 14, y: point.y + 14, text: `X ${Math.round(prev.x + delta.x)} · Y ${Math.round(prev.y + delta.y)}` })
      store().edit((draft) => {
        for (const original of active.original) {
          const node = draft.nodes.find((item) => item.id === original.id)!
          node.x = original.x + delta.x
          node.y = original.y + delta.y
        }
      })
    }
    if (active.type === 'resize') {
      const resized = resizeBox(active.box, active.handle!, delta, event.shiftKey)
      setReadout({ x: point.x + 14, y: point.y + 14, text: `${Math.round(resized.width)} × ${Math.round(resized.height)} px` })
      const changes = active.original.length === 1 ? [{ ...resized, id: active.original[0].id }] : transformBounds(active.original, active.box, resized)
      store().edit((draft) => {
        for (const change of changes) {
          const node = draft.nodes.find((item) => item.id === change.id)!
          const original = active.original.find((item) => item.id === change.id)!
          Object.assign(node, change)
          if (node.type === 'text' && original.type === 'text') node.fontSize = original.fontSize * (node.height / original.height)
        }
      })
    }
    if (active.type === 'rotate') {
      const cx = active.box.x + active.box.width / 2
      const cy = active.box.y + active.box.height / 2
      const angleAt = (position: Point) => Math.atan2(position.y - cy, position.x - cx) * 180 / Math.PI
      let angle = angleAt(location) - angleAt(active.origin)
      if (event.shiftKey) angle = Math.round(angle / 15) * 15
      const displayAngle = Math.round(((active.box.rotation ?? 0) + angle + 360) % 360)
      setReadout({ x: point.x + 14, y: point.y + 14, text: `${displayAngle}°` })
      store().edit((draft) => {
        for (const original of active.original) {
          const node = draft.nodes.find((item) => item.id === original.id)!
          const center = rotate({ x: original.x + original.width / 2 - cx, y: original.y + original.height / 2 - cy }, angle)
          node.x = cx + center.x - original.width / 2
          node.y = cy + center.y - original.height / 2
          node.rotation = (original.rotation + angle + 360) % 360
        }
      })
    }
  }

  function end(cancel = false) {
    if (!gesture.current) return
    const finished = gesture.current
    gesture.current = null
    if (finished.type === 'guide') {
      // Remove guide if dragged back into ruler
      setUserGuides((prev) => prev.filter((g) => {
        if (g.id !== finished.id) return true
        const pos = g.axis === 'x' ? view.x + g.value * sx : view.y + g.value * sy
        return pos > RULER + 2
      }))
    } else if (cancel) store().cancel()
    else store().commit()
    setDragging(false)
    setGuides([])
    setMarquee(undefined)
    setReadout(undefined)
  }

  function openContext(event: ReactMouseEvent) {
    event.preventDefault()
    setContextMenu({ x: event.clientX, y: event.clientY })
  }

  const box = editable.length === 1 ? editable[0] : editable.length ? boundsOf(editable) : undefined
  const renderBox = (node: NodeBounds & { rotation?: number }) => corners(node).map(screen).map(({ x, y }) => x + ',' + y).join(' ')
  const toHandle = (bounds: NodeBounds & { rotation?: number }, x: number, y: number) => {
    const center = { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 }
    const local = rotate({ x: x * bounds.width / 2, y: y * bounds.height / 2 }, bounds.rotation ?? 0)
    return screen({ x: center.x + local.x, y: center.y + local.y })
  }
  const rotateHandle = box ? toHandle(box, 0, -1 - 40 / (box.height * sy)) : undefined
  const rotateAnchor = box ? toHandle(box, 0, -1) : undefined
  const minecraft = doc.canvasMode === 'minecraft'
  const editingNode = editingTextId ? doc.nodes.find((n) => n.id === editingTextId && n.type === 'text' && !n.locked) : undefined

  return <div className="workspace-canvas" ref={viewport} onContextMenu={openContext}
    onDragOver={(event) => { if (event.dataTransfer.types.includes('application/x-sign-layer')) event.preventDefault() }}
    onDrop={(event) => {
      const data = event.dataTransfer.getData('application/x-sign-layer')
      if (data) { event.preventDefault(); onDropNode(data, documentPoint(screenPoint(event))) }
    }}>
    <div className="sign-surface" style={{ left: view.x, top: view.y, width, height }}>
      <SignSvgRenderer doc={doc} svgRef={svgRef} />
      {doc.renderTheme === 'minecraft' && <PixelCanvasOverlay doc={doc} source={svgRef} />}
    </div>

    {view.y > RULER + 24 && <div className="canvas-size-pill" style={{ left: view.x + width / 2, top: view.y - (minecraft ? 26 : 10) }}>
      {minecraft ? `${doc.blocksWidth} × ${doc.blocksHeight} blk · ${out.width} × ${out.height} px` : `${out.width} × ${out.height} px`}
    </div>}

    {templateLockedHit && <div className="template-hint-bar">
      <span>当前为参数化规范模板，请在右侧直接修改内容，或拆解后自由拖拽</span>
      <button className="action primary" onClick={() => store().edit(detachTemplate)}><Layers size={13} /> 拆解为自由图层</button>
    </div>}

    <svg ref={interaction} className={'canvas-overlay ' + (hand ? dragging ? 'grabbing' : 'hand' : '')} width={size.width} height={size.height}
      onPointerDown={(event) => start(event)} onPointerMove={move} onPointerUp={() => end()}
      onPointerCancel={() => end(true)} onLostPointerCapture={() => end(true)}>
      {minecraft && grid && <g className="block-grid">
        {Array.from({ length: doc.blocksWidth - 1 }, (_, index) => {
          const x = view.x + width * (index + 1) / doc.blocksWidth
          return <line key={'x' + index} x1={x} x2={x} y1={view.y} y2={view.y + height} />
        })}
        {Array.from({ length: doc.blocksHeight - 1 }, (_, index) => {
          const y = view.y + height * (index + 1) / doc.blocksHeight
          return <line key={'y' + index} x1={view.x} x2={view.x + width} y1={y} y2={y} />
        })}
      </g>}

      {userGuides.map((g) => g.axis === 'x' ? (
        <line key={g.id} className="user-guide v" x1={view.x + g.value * sx} x2={view.x + g.value * sx} y1={RULER} y2={size.height}
          onPointerDown={(e) => startGuide('x', e, g.id)}
          onDoubleClick={() => setUserGuides((prev) => prev.filter((item) => item.id !== g.id))} />
      ) : (
        <line key={g.id} className="user-guide" x1={RULER} x2={size.width} y1={view.y + g.value * sy} y2={view.y + g.value * sy}
          onPointerDown={(e) => startGuide('y', e, g.id)}
          onDoubleClick={() => setUserGuides((prev) => prev.filter((item) => item.id !== g.id))} />
      ))}

      <g transform={'translate(' + view.x + ' ' + view.y + ') scale(' + sx + ' ' + sy + ')'}>
        {doc.nodes.filter((node) => node.visible).map((node) =>
          <g key={node.id} transform={'translate(' + node.x + ' ' + node.y + ') ' + nodeRotation(node)}>
            <rect width={node.width} height={node.height} fill="transparent" className={node.locked ? 'locked-hit' : 'layer-hit'}
              onPointerDown={(event) => { event.stopPropagation(); start(event, node) }}
              onDoubleClick={(event) => {
                event.stopPropagation()
                if (node.type === 'text' && !node.locked) setEditingTextId(node.id)
              }} />
          </g>)}
      </g>
      {selected.map((node) => <polygon className={'selection ' + (node.locked ? 'locked' : '')} key={node.id} points={renderBox(node)} />)}
      {box && selected.length > 1 && <polygon className="selection" points={renderBox(box)} />}
      {box && rotateHandle && rotateAnchor && <g className="gizmo">
        <line x1={rotateAnchor.x} y1={rotateAnchor.y} x2={rotateHandle.x} y2={rotateHandle.y} />
        <circle cx={rotateHandle.x} cy={rotateHandle.y} r="5" className="rotate-handle"
          onPointerDown={(event) => { event.stopPropagation(); start(event, undefined, 'rotate') }} />
        {resizeHandles.map((handle) => {
          const point = toHandle(box, handle[0], handle[1])
          return <rect key={handle.join(',')} x={point.x - 4} y={point.y - 4} width="8" height="8" rx="1.5"
            style={{ cursor: handle[0] === 0 ? 'ns-resize' : handle[1] === 0 ? 'ew-resize' : handle[0] === handle[1] ? 'nwse-resize' : 'nesw-resize' }}
            onPointerDown={(event) => { event.stopPropagation(); start(event, undefined, handle) }} />
        })}
      </g>}
      {guides.map((guide) => guide.axis === 'x' ?
        <line className="snap-guide" key="x" x1={view.x + guide.value * sx} x2={view.x + guide.value * sx} y1={RULER} y2={size.height} /> :
        <line className="snap-guide" key="y" x1={RULER} x2={size.width} y1={view.y + guide.value * sy} y2={view.y + guide.value * sy} />)}
      {marquee && <polygon className="marquee" points={renderBox(marquee)} />}
    </svg>

    {editingNode && editingNode.type === 'text' && (
      <textarea className="inline-text-editor" autoFocus
        value={editingNode.content}
        style={{
          left: view.x + editingNode.x * sx,
          top: view.y + editingNode.y * sy,
          width: Math.max(120, editingNode.width * sx),
          height: Math.max(38, editingNode.height * sy),
          fontSize: clamp(editingNode.fontSize * sy * 0.72, 13, 40),
          textAlign: editingNode.align,
        }}
        onChange={(event) => store().edit((draft) => {
          const target = draft.nodes.find((n) => n.id === editingNode.id)
          if (target?.type === 'text') { target.content = event.target.value; target.runs = undefined }
        })}
        onBlur={() => setEditingTextId(undefined)}
        onKeyDown={(event) => { if (event.key === 'Escape' || (event.key === 'Enter' && (event.ctrlKey || event.metaKey))) setEditingTextId(undefined) }} />
    )}

    {readout && <div className="readout-badge" style={{ left: readout.x, top: readout.y }}>{readout.text}</div>}

    <Rulers width={size.width} height={size.height} x={view.x} y={view.y}
      sx={minecraft ? width / doc.blocksWidth : sx} sy={minecraft ? height / doc.blocksHeight : sy}
      unit={minecraft ? 'blk' : 'px'} onStartGuide={startGuide} />

    {minecraft && grid && !dragging && (['top', 'right', 'bottom', 'left'] as const).map((edge) => {
      const label = { top: '上侧', right: '右侧', bottom: '下侧', left: '左侧' }[edge]
      const count = edge === 'top' || edge === 'bottom' ? doc.blocksHeight : doc.blocksWidth
      const x = edge === 'left' ? view.x - 14 : edge === 'right' ? view.x + width + 14 : view.x + width / 2
      const y = edge === 'top' ? view.y - 14 : edge === 'bottom' ? view.y + height + 14 : view.y + height / 2
      if (x < 47 || x > size.width - 22 || y < 45 || y > size.height - 35) return null
      return <div key={edge} className={'block-edge ' + edge} style={{ left: x, top: y }}>
        {([-1, 1] as const).map((delta) => {
          const hint = (delta < 0 ? '移除' : '增加') + label + '方块'
          return <button key={delta} title={hint} aria-label={hint} disabled={delta < 0 ? count <= 1 : count >= 16}
            onClick={() => store().edit((draft) => resizeBlockEdge(draft, edge, delta))}>
            {delta < 0 ? <Minus /> : <Plus />}
          </button>
        })}
      </div>
    })}

    <div className="canvas-controls">
      <button title="智能吸附" aria-pressed={snap} className={snap ? 'active' : ''} onClick={() => setSnap(!snap)}><Crosshair /> 吸附</button>
      {minecraft && <button aria-label="方块网格" title="方块网格" aria-pressed={grid} className={grid ? 'active' : ''} onClick={() => setGrid(!grid)}><Grid2X2 /></button>}
      <button aria-label="平移工具" aria-pressed={hand} title="平移 (Space)" className={hand ? 'active' : ''} onClick={() => setHand(!hand)}><Hand /></button>
    </div>

    <div className="zoom-controls">
      <button aria-label="缩小" onClick={() => zoomAt({ x: size.width / 2, y: size.height / 2 }, view.zoom / 1.25)}><Minus /></button>
      <span className="mono">{Math.round(view.zoom * 100)}%</span>
      <button aria-label="放大" onClick={() => zoomAt({ x: size.width / 2, y: size.height / 2 }, view.zoom * 1.25)}><Plus /></button>
      <button aria-label="适合画布" title="适合画布" onClick={fitting}><Maximize /></button>
    </div>

    {contextMenu && <div className="context-menu" style={{ left: contextMenu.x, top: contextMenu.y }} onMouseDown={(e) => e.stopPropagation()}>
      <button disabled={!selected.length} onClick={() => { onDuplicate(selected); setContextMenu(undefined) }}>
        <span>创建副本</span><kbd>Ctrl+D</kbd>
      </button>
      <button disabled={!editable.length} onClick={() => {
        const ids = new Set(editable.map((n) => n.id))
        store().edit((draft) => {
          const picked = draft.nodes.filter((n) => ids.has(n.id))
          draft.nodes = [...draft.nodes.filter((n) => !ids.has(n.id)), ...picked]
        })
        setContextMenu(undefined)
      }}><span>置于顶层</span></button>
      <button disabled={!editable.length} onClick={() => {
        const ids = new Set(editable.map((n) => n.id))
        store().edit((draft) => {
          const picked = draft.nodes.filter((n) => ids.has(n.id))
          draft.nodes = [...picked, ...draft.nodes.filter((n) => !ids.has(n.id))]
        })
        setContextMenu(undefined)
      }}><span>置于底层</span></button>
      <button disabled={!editable.length} onClick={() => {
        const ids = new Set(editable.map((n) => n.id))
        store().edit((draft) => {
          const targets = draft.nodes.filter((n) => ids.has(n.id))
          const b = boundsOf(targets)
          const dx = (draft.width - b.width) / 2 - b.x
          const dy = (draft.height - b.height) / 2 - b.y
          for (const n of targets) { n.x += dx; n.y += dy }
        })
        setContextMenu(undefined)
      }}><span>画板居中</span></button>
      <hr />
      {doc.templateBinding?.lockedLayout && <button onClick={() => { store().edit(detachTemplate); setContextMenu(undefined) }}>
        <span>拆解参数化模板</span>
      </button>}
      {userGuides.length > 0 && <button onClick={() => { setUserGuides([]); setContextMenu(undefined) }}>
        <span>清除辅助线 ({userGuides.length})</span>
      </button>}
      <button className="danger" disabled={!editable.length} onClick={() => {
        const ids = new Set(editable.map((n) => n.id))
        store().edit((draft) => { draft.nodes = draft.nodes.filter((n) => !ids.has(n.id)) })
        setContextMenu(undefined)
      }}><span>删除图层</span><kbd>Del</kbd></button>
    </div>}
  </div>
}
