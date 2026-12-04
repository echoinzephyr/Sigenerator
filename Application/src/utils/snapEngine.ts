import type { NodeBounds, SceneNode } from '../types/document'

export interface Point { x: number; y: number }
export interface Guide { axis: 'x' | 'y'; value: number }
export const clamp = (value: number, minimum: number, maximum: number) => Math.min(maximum, Math.max(minimum, value))

export function rotate({ x, y }: Point, degrees: number): Point {
  const theta = degrees * Math.PI / 180
  return { x: x * Math.cos(theta) - y * Math.sin(theta), y: x * Math.sin(theta) + y * Math.cos(theta) }
}

export function corners(node: NodeBounds & { rotation?: number }): Point[] {
  const cx = node.x + node.width / 2
  const cy = node.y + node.height / 2
  return [[-1,-1], [1,-1], [1,1], [-1,1]].map(([x, y]) => {
    const delta = rotate({ x: x * node.width / 2, y: y * node.height / 2 }, node.rotation ?? 0)
    return { x: cx + delta.x, y: cy + delta.y }
  })
}

export function boundsOf(nodes: (NodeBounds & { rotation?: number })[]): NodeBounds {
  const points = nodes.flatMap(corners)
  const x = Math.min(...points.map((point) => point.x))
  const y = Math.min(...points.map((point) => point.y))
  return { x, y, width: Math.max(...points.map((point) => point.x)) - x, height: Math.max(...points.map((point) => point.y)) - y }
}

export function intersects(a: NodeBounds, b: NodeBounds) {
  return a.x <= b.x + b.width && a.x + a.width >= b.x && a.y <= b.y + b.height && a.y + a.height >= b.y
}

function edgePositions(box: NodeBounds, axis: 'x' | 'y') {
  const start = box[axis]
  const length = axis === 'x' ? box.width : box.height
  return [start, start + length / 2, start + length]
}

export function findSnap(moving: NodeBounds, targets: NodeBounds[], tolerance: Point, grid?: Point) {
  const delta = { x: 0, y: 0 }
  const guides: Guide[] = []
  for (const axis of ['x', 'y'] as const) {
    let best = tolerance[axis]
    const positions = edgePositions(moving, axis)
    const stops = targets.flatMap((target) => edgePositions(target, axis))
    for (const position of positions) {
      const candidates = grid ? [...stops, Math.round(position / grid[axis]) * grid[axis]] : stops
      for (const stop of candidates) {
        const distance = stop - position
        if (Math.abs(distance) > best) continue
        best = Math.abs(distance)
        delta[axis] = distance
        const guide = { axis, value: stop }
        const index = guides.findIndex((entry) => entry.axis === axis)
        if (index === -1) guides.push(guide)
        else guides[index] = guide
      }
    }
  }
  return { delta, guides }
}

export const resizeHandles = [[-1,-1], [0,-1], [1,-1], [1,0], [1,1], [0,1], [-1,1], [-1,0]] as const
export type Handle = (typeof resizeHandles)[number]

export function resizeBox(box: NodeBounds & { rotation?: number }, handle: Handle, delta: Point, uniform: boolean): NodeBounds {
  const angle = box.rotation ?? 0
  const local = rotate(delta, -angle)
  const [horizontal, vertical] = handle
  let width = Math.max(1, box.width + local.x * horizontal)
  let height = Math.max(1, box.height + local.y * vertical)
  if (uniform) {
    const sx = width / box.width
    const sy = height / box.height
    const scale = vertical === 0 || (horizontal !== 0 && Math.abs(sx - 1) > Math.abs(sy - 1)) ? sx : sy
    width = box.width * scale
    height = box.height * scale
  }
  const centerMove = rotate({ x: (width - box.width) * horizontal / 2, y: (height - box.height) * vertical / 2 }, angle)
  return { x: box.x + (box.width - width) / 2 + centerMove.x, y: box.y + (box.height - height) / 2 + centerMove.y, width, height }
}

export function transformBounds(nodes: SceneNode[], before: NodeBounds, after: NodeBounds) {
  const sx = after.width / before.width
  const sy = after.height / before.height
  return nodes.map((node) => ({
    id: node.id, x: after.x + (node.x - before.x) * sx, y: after.y + (node.y - before.y) * sy,
    width: node.width * sx, height: node.height * sy,
  }))
}
