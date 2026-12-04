import { useCallback, useEffect, useRef, useState, type DragEvent, type PointerEvent, type ReactNode, type WheelEvent } from 'react'

interface StudioViewportProps {
  boardWidth: number
  boardHeight: number
  zoom: number
  onZoomChange: (zoom: number) => void
  onBackgroundClick?: () => void
  onDragOverBoard?: (e: DragEvent<HTMLDivElement>) => void
  onDropBoard?: (e: DragEvent<HTMLDivElement>) => void
  onDragLeaveBoard?: () => void
  topOverlay?: ReactNode
  bottomOverlay?: ReactNode
  emptyHint?: ReactNode
  children: ReactNode
}

export function StudioViewport({
  boardWidth, boardHeight, zoom, onZoomChange, onBackgroundClick,
  onDragOverBoard, onDropBoard, onDragLeaveBoard,
  topOverlay, bottomOverlay, emptyHint, children,
}: StudioViewportProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [dragging, setDragging] = useState(false)
  const [isDragOver, setIsDragOver] = useState(false)
  const dragOrigin = useRef<{ x: number; y: number; px: number; py: number; moved: boolean } | null>(null)
  const initializedRef = useRef(false)

  const fitToView = useCallback(() => {
    const el = containerRef.current
    if (!el) return
    const padX = 72
    const padY = 128
    const availW = Math.max(200, el.clientWidth - padX)
    const availH = Math.max(120, el.clientHeight - padY)
    const fit = Math.min(availW / Math.max(1, boardWidth), availH / Math.max(1, boardHeight), 1.15)
    const pct = Math.max(20, Math.min(200, Math.round(fit * 100)))
    onZoomChange(pct)
    setPan({ x: 0, y: 0 })
  }, [boardWidth, boardHeight, onZoomChange])

  // Auto-fit once on mount and whenever board dimensions change significantly
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      fitToView()
      initializedRef.current = true
    })
    return () => cancelAnimationFrame(id)
  }, [boardWidth, boardHeight, fitToView])

  function handlePointerDown(e: PointerEvent<HTMLDivElement>) {
    // Allow panning with middle button anywhere, or left button on empty canvas background
    const target = e.target as HTMLElement
    const isMiddle = e.button === 1
    const isBackground = e.button === 0 && !target.closest('[data-board-interactive], button, input, select, .studio-canvas-float-top, .studio-context-bar')
    if (!isMiddle && !isBackground) return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    dragOrigin.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y, moved: false }
    setDragging(true)
  }

  function handlePointerMove(e: PointerEvent<HTMLDivElement>) {
    const o = dragOrigin.current
    if (!o) return
    const dx = e.clientX - o.x
    const dy = e.clientY - o.y
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) o.moved = true
    setPan({ x: o.px + dx, y: o.py + dy })
  }

  function handlePointerUp(e: PointerEvent<HTMLDivElement>) {
    const o = dragOrigin.current
    if (!o) return
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
    dragOrigin.current = null
    setDragging(false)
    if (!o.moved && e.button === 0) {
      onBackgroundClick?.()
    }
  }

  function handleWheel(e: WheelEvent<HTMLDivElement>) {
    e.preventDefault()
    const delta = e.deltaY < 0 ? 10 : -10
    const next = Math.max(20, Math.min(250, zoom + delta))
    onZoomChange(next)
  }

  return <div
    ref={containerRef}
    className={'studio-canvas-area ' + (dragging ? 'panning ' : '') + (isDragOver ? 'drop-active' : '')}
    onPointerDown={handlePointerDown}
    onPointerMove={handlePointerMove}
    onPointerUp={handlePointerUp}
    onPointerCancel={handlePointerUp}
    onWheel={handleWheel}
    onDoubleClick={(e) => {
      const target = e.target as HTMLElement
      if (!target.closest('[data-board-interactive], button, .studio-canvas-float-top, .studio-context-bar')) {
        fitToView()
      }
    }}
    onDragOver={(e) => {
      if (onDragOverBoard) {
        e.preventDefault()
        setIsDragOver(true)
        onDragOverBoard(e)
      }
    }}
    onDragLeave={(e) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
        setIsDragOver(false)
        onDragLeaveBoard?.()
      }
    }}
    onDrop={(e) => {
      setIsDragOver(false)
      if (onDropBoard) {
        e.preventDefault()
        onDropBoard(e)
      }
    }}
  >
    {topOverlay}

    <div
      className="studio-pan-stage"
      style={{ transform: `translate(calc(-50% + ${pan.x}px), calc(-50% + ${pan.y}px)) scale(${zoom / 100})` }}
    >
      <div className="studio-board-frame" data-board-interactive>
        {children}
      </div>
    </div>

    {emptyHint}

    {/* Quick Fit-to-View pill in bottom-right */}
    <button
      type="button"
      className="studio-fit-btn"
      title="自适应居中 (或双击背景)"
      onClick={(e) => { e.stopPropagation(); fitToView() }}
    >
      适应视口
    </button>

    {bottomOverlay}
  </div>
}
