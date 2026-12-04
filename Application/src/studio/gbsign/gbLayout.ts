import { badge, icon, shape, text, arrow } from '../../standards/helpers'
import { GB_COLORS as C, computeGbBoardMetrics, gbTextWidth } from '../../standards/gb5768Spec'
import { createDocument, type Direction, type SceneNode } from '../../types/document'
import type { GbSignDoc } from '../types/studio'
import { gbCatalogById, type GbCatalogEntry, type GbValue } from './gbCatalog'

type Box = { x: number; y: number; width: number; height: number }
type Point = readonly [number, number]
type Size = Pick<Box, 'width' | 'height'>

const rootBox = (width: number, height: number): Box => ({ x: 0, y: 0, width, height })
const linesOf = (text: string, max = 5) => text.split(/\r?\n/).slice(0, max)
const mm = (value: number) => Math.round(value * 10) / 10
const centered = (box: Box, width: number, height = width): Box =>
  ({ x: box.x + (box.width - width) / 2, y: box.y + (box.height - height) / 2, width, height })
const inset = (box: Box, space: number): Box =>
  ({ x: box.x + space, y: box.y + space, width: box.width - 2 * space, height: box.height - 2 * space })
const quantity = (content: string) => content.trim().match(/^([+-]?\d+(?:\.\d+)?)\s*([a-z]+(?:\/[a-z]+)?)$/i)
const quantityWidth = (value: string, h: number) => {
  const parts = quantity(value)
  return parts ? gbTextWidth(parts[1], h) + h * .16 + gbTextWidth(parts[2], h / 2) : gbTextWidth(value, h)
}
const darkWarning = (variant?: string) => ['black', 'ice', 'rain', 'fog', 'weather'].includes(variant ?? '')

function roundedPolygon(box: Size, points: readonly Point[], radius: number) {
  const coord = (x: number, y: number) => `${x * 100 / box.width} ${y * 100 / box.height}`
  const corners = points.map(([x, y], index) => {
    const prev = points[(index + points.length - 1) % points.length]
    const next = points[(index + 1) % points.length]
    const unit = ([px, py]: Point) => {
      const length = Math.hypot(px - x, py - y)
      return [(px - x) / length, (py - y) / length] as const
    }
    const [ax, ay] = unit(prev)
    const [bx, by] = unit(next)
    const halfAngle = Math.acos(Math.max(-1, Math.min(1, ax * bx + ay * by))) / 2
    const offset = radius / Math.tan(halfAngle)
    return [coord(x + ax * offset, y + ay * offset), coord(x + bx * offset, y + by * offset)]
  })
  const r = `${radius * 100 / box.width} ${radius * 100 / box.height}`
  return corners.map(([start, end], i) => `${i ? 'L' : 'M'}${start} A${r} 0 0 1 ${end}`).join(' ') + ' Z'
}

function measureSign(doc: GbSignDoc, entry: GbCatalogEntry) {
  const { layout, category } = entry
  const content = linesOf(doc.text)
  const m = computeGbBoardMetrics(doc.speed, content, { reducedText: category === 'auxiliary' || category === 'notice' })
  const { spec, h, inset: margin } = m
  const { diameter: d, triangleSide: a } = spec
  const symbol = doc.symbol || entry.symbol
  const textWidth = Math.max(...content.map((line) => gbTextWidth(line, h)), gbTextWidth(doc.english, m.latinHeight))
  const routeWidth = gbTextWidth(doc.route, h)
  const rowCount = layout === 'stack' && category === 'expressway' ? 2 : doc.rows.length
  const rowHeight = h + m.rowGap
  let plate = rootBox(Math.ceil(Math.max(m.widthMm, textWidth + 2 * margin)), m.heightMm)
  let c: number = m.c, b: number = m.b, R: number = m.R
  let tabHeight = 0
  const at = (width: number, height: number) => { plate = rootBox(Math.ceil(width), Math.ceil(height)) }
  if (layout === 'triangle' || layout === 'slope' || layout === 'yield') {
    const yieldSide = doc.speed === 'under40' ? 700 : 900
    const side = layout === 'yield' ? yieldSide : a
    c = layout === 'yield' ? yieldSide / 10 : spec.triangleEdge
    b = layout === 'yield' ? (yieldSide === 700 ? 4 : 6) : spec.triangleMargin
    R = layout === 'yield' ? (yieldSide === 700 ? 30 : 40) : spec.triangleRadius
    if (darkWarning(entry.variant)) {
      b += c
      c = 0
    }
    const outerRadius = R + b
    at(side, (side + 2 * outerRadius * (Math.sqrt(3) - 1)) * Math.sqrt(3) / 2 - outerRadius)
  } else if (layout === 'stop') {
    const side = doc.speed === 'under40' ? 600 : 800
    at(side, side)
    c = side === 600 ? 20 : 30
    b = 0
    R = 0
  } else if (layout === 'prohibited' || layout === 'restriction' || layout === 'release' || layout === 'mandatory') {
    at(d, d)
    c = layout === 'mandatory' ? 0 : layout === 'release' ? d * .035 : spec.circleEdge
    b = spec.circleMargin
    R = d / 2
  } else if (layout === 'zone') {
    at(doc.speed === 'under40' ? 900 : 1200, doc.speed === 'under40' ? 1300 : 1700)
    c = doc.speed === 'under40' ? 20 : 30
    R = 40
  } else if (layout === 'crossbuck') {
    at(a, a * .64)
    c = b = R = 0
  } else if (layout === 'chevron') {
    at(400, 600)
    c = b = R = 0
  } else if (layout === 'flood-gauge') {
    at(200, 1950)
    c = b = 0
    R = 100
  } else if (entry.variant === 'rail-stripes') {
    at(240, 900)
  } else if (layout === 'post') {
    at(category === 'expressway' ? 700 : 450, category === 'expressway' ? 480 : 600)
    c = 12; b = 9; R = 35
  } else if (layout === 'hectometer') {
    at(150, 150)
    c = 0; b = 0; R = 75
  } else if (layout === 'shield') {
    at(Math.max(3.2 * h, routeWidth + h, textWidth + h), category === 'expressway' ? (doc.text ? 2.75 : 1.9) * h : 1.5 * h)
  } else if (layout === 'vertical') {
    at(1.7 * h, Math.max(3, Array.from(doc.text).length) * 1.2 * h + 2 * margin)
  } else if (layout === 'distance' || layout === 'stack') {
    const longestName = Math.max(...doc.rows.map((row) => gbTextWidth(row.name, h)), 2 * h)
    const longestValue = Math.max(...doc.rows.map((row) => quantityWidth(row.distance, h)), 1.8 * h)
    at(longestName + longestValue + 2 * margin + (layout === 'stack' || symbol ? 2 * h : h),
      (rowCount - 1) * rowHeight + h + 2 * margin + (doc.route ? 1.4 * h : 0))
  } else if (layout === 'gantry') {
    const laneWidth = Math.max(3.1 * h, ...doc.lanes.map((lane) => gbTextWidth(lane.name, h) + h))
    at(laneWidth * doc.lanes.length, 3.9 * h)
  } else if (layout === 'junction') {
    const place = Math.max(...doc.rows.map((row) => gbTextWidth(row.name, h)), 2 * h)
    at(2 * place + 3 * h + 2 * margin, 5 * h + 2 * margin)
  } else if (layout === 'lane') {
    if (symbol) {
      at(Math.max(d * .8, textWidth + .55 * h), d)
    } else if (entry.id === 'mandatory-10') {
      at(d, d / 2)
    } else {
      at(700, 900)
    }
    c = 0
    b = spec.circleMargin
    R = 40
  } else if (layout === 'dead-end' || layout === 'detour' || (layout === 'facility' && !doc.text && !entry.value && !entry.direction)) {
    const side = category === 'tourism' ? (doc.speed === 'under40' ? 450 : 600) : d
    at(side, side)
    if (category === 'tourism' || category === 'mandatory') { c = side * .035; b = side * .025; R = side * .07 }
  } else if (layout === 'auxiliary') {
    const longest = Math.max(...linesOf(doc.text, 3).map((row) => gbTextWidth(row, h)))
    at(Math.max(3.2 * h, longest + 2 * margin + (entry.direction ? 1.1 * h : 0)),
      Math.max(symbol ? 2 * h : 0, linesOf(doc.text, 3).length * rowHeight - m.rowGap + 2 * margin))
  } else if (layout === 'exit-tab') {
    at(Math.max(3 * h, gbTextWidth(doc.exit, h) + 2.4 * h), 1.45 * h)
  } else if (layout === 'exit') {
    tabHeight = Math.ceil(h * .9)
    at(Math.max(plate.width, 5.4 * h, textWidth + 3.3 * h, gbTextWidth(doc.exit, h) + 3 * h, routeWidth + 2.7 * h), 2 * margin + (doc.route ? 1.25 * h : 0) + (doc.english ? 1.8 : 1.15) * h + (entry.value ? 1.25 * h : 0))
  } else if (layout === 'service') {
    at(Math.max(plate.width, textWidth + quantityWidth(doc.value, h) + 3 * h, doc.facilities.length * 1.25 * h + 1.1 * h),
      h * ((doc.facilities.length ? 3.25 : 1.9) + (doc.english ? .65 : 0)))
  } else if (layout === 'entrance') {
    const longest = Math.max(...doc.rows.map((row) => gbTextWidth(row.name, h)), routeWidth)
    at(Math.max(5.5 * h, longest + 3.2 * h), (entry.variant === 'two' ? 4.5 : 3.6) * h)
  } else if (entry.variant === 'advisory') {
    at(Math.max(2.8 * h, quantityWidth(doc.value + ' km/h', h) + 2 * margin), 1.7 * h)
  } else if (layout === 'notice' && entry.variant === 'vertical') {
    at(1.8 * h, h * (1.4 + Math.max(1, doc.text.replace(/\s/g, '').length) * 1.13))
  } else if (layout === 'notice' && (entry.variant === 'no-phone' || entry.variant === 'no-litter')) {
    at(textWidth + 2 * margin + 1.85 * h, m.heightMm)
  } else if (layout === 'notice' && entry.variant === 'seatbelt') {
    at(textWidth + 2 * margin, m.heightMm + 3.15 * h)
  } else if (entry.variant === 'lane-control') {
    at(Math.max(textWidth + 2 * margin, h * 7.2), h * 6.75)
  } else {
    const features = (entry.direction ? 1.45 * h : 0) + (doc.route ? routeWidth + .5 * h : 0)
    const iconSpace = (symbol || entry.mark || layout === 'start-end') ? 1.65 * h : 0
    const numericHeight = entry.value ? 1.3 * h : 0
    const englishHeight = doc.english ? .7 * h : 0
    at(Math.max(plate.width, textWidth + 2 * margin + features, gbTextWidth(doc.value, h) + 2 * margin + features),
      plate.height + Math.ceil(iconSpace + numericHeight + englishHeight))
  }
  plate.y = tabHeight
  const auxEntry = doc.auxiliary && gbCatalogById.get(doc.auxiliary.entryId)
  const plaqueH = computeGbBoardMetrics(doc.speed, 1, { reducedText: true }).h
  const plaqueHeight = auxEntry && doc.auxiliary ? Math.ceil(plaqueH * (1.4 * linesOf(doc.auxiliary.text, 3).length + .6)) : 0
  const heightMm = plate.height + tabHeight + plaqueHeight
  return { ...m, c, b, R, plate, tabHeight, plaqueHeight, plaqueH, widthMm: plate.width, heightMm }
}

function colorFor(doc: GbSignDoc, entry: GbCatalogEntry) {
  if (doc.palette !== 'standard') {
    return ({ blue: C.blue, green: C.green, yellow: C.yellow, fluorescent: C.fluorescentYellowGreen, orange: C.orange, pink: C.fluorescentPink })[doc.palette]
  }
  if (darkWarning(entry.variant)) return C.black
  if (entry.variant === 'orange') return C.orange
  if (entry.variant === 'pink') return C.fluorescentPink
  if (entry.category === 'warning') return C.yellow
  if (entry.category === 'expressway') return C.green
  if (entry.category === 'tourism') return C.brown
  if (entry.category === 'road-guide' || entry.category === 'mandatory') return C.blue
  return C.white
}

function suffix(value: string, kind?: GbValue) {
  const unit = kind === 'height' || kind === 'width' ? 'm' : kind === 'weight' || kind === 'axle' ? 't' : kind === 'slope' ? '%' : ''
  return value && unit && !value.toLowerCase().endsWith(unit) ? value + unit : value
}

export function getGbSignDimensions(doc: GbSignDoc, dimensions = doc.dimensions) {
  const entry = gbCatalogById.get(doc.entryId)!
  const metrics = measureSign(doc, entry)
  const pad = dimensions ? Math.ceil(Math.max(120, metrics.h * .9)) : 0
  const canvasWidthMm = metrics.widthMm + pad * 2
  const canvasHeightMm = metrics.heightMm + pad * 2
  const scale = Math.min(1, 960 / Math.max(canvasWidthMm, canvasHeightMm))
  return {
    ...metrics, pad, canvasWidthMm, canvasHeightMm, svgPerMm: scale,
    width: Math.max(1, Math.round(canvasWidthMm * scale)),
    height: Math.max(1, Math.round(canvasHeightMm * scale)),
  }
}

export function buildGbSignScene(doc: GbSignDoc, dimensions = doc.dimensions) {
  const entry = gbCatalogById.get(doc.entryId)!
  const m = getGbSignDimensions(doc, dimensions)
  const { category, layout, mark, variant } = entry
  const { plate: p, h, spec, c, b, R } = m
  const { width: w, height, y } = p
  const symbol = doc.symbol || entry.symbol
  const value = suffix(doc.value, entry.value)
  const background = colorFor(doc, entry)
  const ink: string = ([C.white, C.yellow, C.fluorescentYellowGreen, C.orange, C.fluorescentPink] as string[]).includes(background) ? C.black
    : darkWarning(variant) ? C.yellow : C.white
  const frame = doc.frameColor ?? ink
  const nodes: SceneNode[] = []
  const rect = (name: string, box: Box, color: string, radius = 0) => {
    nodes.push(shape(name, box.x, box.y, box.width, box.height, color, { radius }))
  }
  const path = (name: string, box: Box, d: string, color: string) => {
    nodes.push({ ...shape(name, box.x, box.y, box.width, box.height, color, { kind: 'path' }), path: d })
  }
  const ellipse = (name: string, box: Box, color: string) => {
    nodes.push(shape(name, box.x, box.y, box.width, box.height, color, { kind: 'ellipse' }))
  }
  const label = (name: string, content: string, box: Box, size: number, color = ink, align: 'center' | 'left' | 'right' = 'center') => {
    if (!content) return
    const fontSize = Math.min(size, size * box.width / Math.max(1, gbTextWidth(content.trimStart(), size)))
    nodes.push(text(name, content, box.x, box.y + (box.height - fontSize) / 2, box.width, fontSize, color, { align }))
  }
  const numberWithUnit = (name: string, content: string, box: Box, size: number, color = ink, align: 'center' | 'left' | 'right' = 'center') => {
    const pieces = quantity(content)
    if (!pieces) {
      label(name, content, box, size, color, align)
      return
    }
    const fit = Math.min(size, size * box.width / quantityWidth(content, size))
    const number = gbTextWidth(pieces[1], fit)
    const unit = gbTextWidth(pieces[2], fit / 2)
    const gap = fit * .16
    const total = number + gap + unit
    const x = align === 'right' ? box.x + box.width - total : align === 'left' ? box.x : box.x + (box.width - total) / 2
    label(name, pieces[1], { ...box, x, width: number }, fit, color, 'left')
    label(name + '单位', ' ' + pieces[2], { ...box, x: x + number + gap, y: box.y + fit * .19, width: unit }, fit / 2, color, 'left')
  }
  const pictogram = (name: string, id: string, box: Box, color = ink, mirror = false) => {
    const size = Math.min(box.width, box.height)
    const fit = centered(box, size)
    nodes.push({ ...icon(id, fit.x, fit.y, size, color, name), mirror: mirror || undefined })
  }
  const direction = (name: string, dir: Direction, box: Box, color = ink) => {
    const size = Math.min(box.width, box.height)
    const fit = centered(box, size)
    nodes.push(arrow(name, 'gb5768', dir, fit.x, fit.y, size, color))
  }
  const border = (name: string, box: Box, color: string, edge: string, size = c, margin = b, radius = R) => {
    rect(name, box, color, radius)
    if (size <= 0) return
    rect(name + '边框', inset(box, margin), edge, Math.max(0, radius - margin))
    rect(name + '内底', inset(box, margin + size), color, Math.max(0, radius - margin - size))
  }
  const bar = (name: string, x1: number, y1: number, x2: number, y2: number, thick: number, color: string) => {
    const length = Math.hypot(x2 - x1, y2 - y1)
    const node = shape(name, (x1 + x2 - length) / 2, (y1 + y2 - thick) / 2, length, thick, color)
    node.rotation = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI
    nodes.push(node)
  }
  const drawArrow = (name: string, box: Box, color = ink, dir = doc.direction) => {
    if (variant === 'straight') {
      const left = dir === 'turn-left'
      const d = left
        ? 'M42 92V48H24V61L4 41L24 21V34H42V25H28L50 3L72 25H58V92Z'
        : 'M42 92V25H28L50 3L72 25H58V34H76V21L96 41L76 61V48H58V92Z'
      path(name, centered(box, Math.min(box.width, box.height)), d, color)
    } else {
      direction(name, dir, box, color)
      if (variant === 'left-turn') direction(name + '左转', 'turn-left', { ...box, width: box.width * .55 }, color)
    }
  }

  function triangularPlate(inverted: boolean) {
    const outerRadius = R + (darkWarning(variant) ? spec.triangleMargin : b)
    const cornerTrim = outerRadius * (Math.sqrt(3) - 1)
    const virtualWidth = w + 2 * cornerTrim
    const outerH = virtualWidth * Math.sqrt(3) / 2
    function layer(name: string, edge: number, radius: number, color: string) {
      const left = Math.sqrt(3) * edge - cornerTrim
      const top = y + (inverted ? edge : 2 * edge - outerRadius)
      const box = { x: left, y: top, width: virtualWidth - 2 * Math.sqrt(3) * edge, height: outerH - 3 * edge }
      const { width, height } = box
      const points: Point[] = inverted ? [[0, 0], [width, 0], [width / 2, height]] : [[width / 2, 0], [width, height], [0, height]]
      path(name, box, roundedPolygon(box, points, Math.max(.1, radius)), color)
    }
    const dark = darkWarning(variant)
    const base = inverted ? C.white : dark ? C.yellow : background
    layer('三角衬边', 0, outerRadius, base)
    if (!dark) layer('三角边框', b, R, inverted ? C.red : C.black)
    layer('三角内底', b + c, R - c, dark ? C.black : base)
    const body = { x: w * .255, y: y + height * (inverted ? .055 : .36), width: w * .49, height: height * .52 }
    if (variant === 'traffic-light') {
      const light = centered(body, w * .165, height * .51)
      rect('信号灯外壳', light, C.black, w * .02)
      const lights = [C.red, C.yellow, C.green]
      lights.forEach((color, index) => {
        ellipse('信号灯 ' + index, { x: light.x + light.width * .23, y: light.y + light.height * (.07 + index * .31), width: light.width * .54, height: light.width * .54 }, color)
      })
    } else if (variant === 'ice') {
      const flake = centered(body, Math.min(body.width, body.height) * .82)
      const snowArm = 'M45 8H55V24L66 17L72 26L55 37V63L72 74L66 83L55 76V92H45V76L34 83L28 74L45 63V37L28 26L34 17L45 24Z'
      for (const angle of [0, 60, 120]) {
        path('雪花 ' + angle, flake, snowArm, C.yellow)
        nodes[nodes.length - 1].rotation = angle
      }
    } else if (variant === 'rain' || variant === 'weather') {
      const cloud = 'M9 44Q10 32 22 34Q24 21 38 24Q47 8 60 21Q75 17 80 30Q93 29 95 44Z'
      path('云层', body, cloud, C.yellow)
      const weather = variant === 'rain'
        ? 'M21 55H26L22 68H17Z M43 55H48L44 68H39Z M65 55H70L66 68H61Z M84 55H89L85 68H80Z M29 74H34L30 87H25Z M51 74H56L52 87H47Z M73 74H78L74 87H69Z'
        : 'M48 44H66L53 63H68L39 96L46 72H35Z'
      path('天气图形', body, weather, C.yellow)
    } else if (variant === 'rail-gate') {
      path('道口栏杆', body, 'M7 26H93V37H7Z M7 61H93V73H7Z M13 10H22V94H13Z M46 10H55V94H46Z M79 10H88V94H79Z', C.black)
    } else if (layout === 'slope') {
      if (symbol) pictogram('坡面', symbol, { ...body, y: body.y + body.height * .15 }, C.black)
      direction('坡向箭头', symbol === 'gb-uphill' ? 'up-right' : 'down-right',
        { ...body, x: body.x + body.width * .44, y: body.y + body.height * .61, width: body.width * .24, height: body.height * .24 }, background)
      label('坡度', value, { ...body, height: body.height * .48 }, w * .155, C.black)
    } else if (entry.silhouette) {
      path('交叉路口图形', centered(body, Math.min(body.width, body.height)), entry.silhouette, C.black)
    } else if (symbol) {
      pictogram('警告图形', symbol, body, C.black, variant === 'mirror')
    } else {
      for (const [index, row] of linesOf(doc.text, 3).entries()) {
        const rowH = body.height / linesOf(doc.text, 3).length
        label('警告文字 ' + (index + 1), row, { ...body, y: body.y + rowH * index, height: rowH }, Math.min(rowH, doc.text === '!' ? w * .5 : w * .26), dark ? C.yellow : C.black)
      }
    }
  }

  function circlePlate(box: Box, released = layout === 'release') {
    const diameter = box.width
    const grey = released ? C.gray : C.black
    const parked = mark === 'parking' || mark === 'long-parking'
    const required = layout === 'mandatory'
    const ring = diameter * (released && layout !== 'zone' ? .035 : .1)
    const rim = diameter * spec.circleMargin / spec.diameter
    const colored = required || mark === 'no-entry' || (parked && !released)
    const ringColor = released ? C.black : variant === 'green' ? C.green : C.red
    ellipse('圆形衬边', box, C.white)
    ellipse('圆形边框', inset(box, rim), required ? background : ringColor)
    if (!required && mark !== 'no-entry') ellipse('圆形内底', inset(box, rim + ring), parked && !released ? C.blue : C.white)
    const content = centered(box, diameter * .66)
    const half = diameter / 2
    const cx = box.x + half
    const cy = box.y + half
    const symbolColor = colored ? C.white : grey
    if (mark === 'no-entry') {
      rect('禁止驶入横杠', centered(box, diameter * .66, diameter * .115), C.white)
    } else if (mark === 'passing' || mark === 'priority') {
      const left = { ...content, width: content.width / 2 }
      const right = { ...left, x: left.x + left.width }
      if (mark === 'passing') {
        pictogram('超车车辆', 'gb-car-side', left, released ? C.gray : C.red)
        pictogram('同向车辆', 'gb-car-side', right, grey)
      } else {
        direction('来车方向', 'down', left, grey)
        direction('行车方向', 'up', right, C.red)
      }
    } else if (mark === 'paired') {
      const vertical = variant === 'vertical-divider'
      const first = vertical ? { ...content, width: content.width / 2 } : { ...content, height: content.height / 2 }
      const second = vertical ? { ...first, x: first.x + first.width } : { ...first, y: first.y + first.height }
      pictogram('第一类', symbol ?? 'gb-car-side', first, symbolColor)
      pictogram('第二类', required ? 'gb-walking' : 'gb-motorcycle', second, symbolColor)
      if (vertical) bar('分隔线', cx, content.y, cx, content.y + content.height, diameter * .02, symbolColor)
    } else if (symbol) {
      pictogram('标志图形', symbol, content, symbolColor)
    } else if (entry.value) {
      const kind = entry.value
      const long = kind === 'width' || kind === 'height'
      const textBox = centered(box, diameter * (long ? .47 : .69), diameter * .38)
      if (kind === 'axle') {
        textBox.y -= diameter * .09
        path('车轴', content, 'M20 72H80V79H20Z M16 66H28V87H16Z M72 66H84V87H72Z', C.black)
      }
      if (kind === 'width') pictogram('限宽三角', 'gb-width-arrows', centered(box, diameter * .74), C.black)
      if (kind === 'height') path('限高三角', content, 'M35 5H65L50 21Z M35 95H65L50 79Z', C.black)
      if (kind === 'minimum') bar('最低限速横线', cx - diameter * .21, cy + diameter * .23, cx + diameter * .21, cy + diameter * .23, diameter * .022, C.white)
      label('限制数值', value, textBox, diameter * (long ? .29 : .45), layout === 'zone' ? C.black : symbolColor)
    } else if (doc.text) {
      if (entry.id === 'prohibition-41') {
        const line = { x: cx - diameter * .32, y: cy - diameter * .025, width: diameter * .64, height: diameter * .085 }
        rect('检查横线', line, C.black, line.height / 2)
        label('检查文字', doc.text, { ...content, y: cy + diameter * .09, height: diameter * .18 }, diameter * .185, C.black)
      } else if (layout !== 'zone') {
        label('标志文字', doc.text, { ...content, y: content.y - diameter * .08 }, diameter * .27, symbolColor)
        label('第二语言', doc.english, { ...content, y: content.y + diameter * .21 }, diameter * .105, symbolColor)
      }
    } else if (entry.direction) {
      drawArrow('指示箭头', content, symbolColor)
    }
    if (released && layout !== 'zone') {
      const radius = half - rim - ring - diameter * .01
      for (let stripe = -2; stripe <= 2; stripe++) {
        const offset = stripe * diameter * .062
        const chord = Math.sqrt(radius * radius - offset * offset) / Math.SQRT2
        const cross = offset / Math.SQRT2
        bar('解除斜杠 ' + stripe, cx - chord + cross, cy + chord + cross, cx + chord + cross, cy - chord + cross, diameter * .014, C.black)
      }
    } else if (parked || (layout === 'prohibited' && (symbol || entry.direction || mark === 'paired'))) {
      const extent = diameter * .315
      const slashWidth = diameter * spec.slash / spec.diameter
      bar('禁止斜杠', cx - extent, cy - extent, cx + extent, cy + extent, slashWidth, ringColor)
      if (mark === 'parking') bar('禁止交叉斜杠', cx - extent, cy + extent, cx + extent, cy - extent, slashWidth, ringColor)
    }
  }

  function routeShield(name: string, route: string, box: Box, express: boolean) {
    if (!route) return
    const isProvincial = /^S/i.test(route)
    const kind = express ? 'gb-expressway' : isProvincial ? 'gb-provincial' : /^G/i.test(route) ? 'gb-national' : 'gb-county'
    nodes.push(badge(name, kind, route, box.x, box.y, box.width, box.height, C.green, C.white,
      express && isProvincial ? '省级高速' : undefined, express && isProvincial ? C.yellow : undefined))
  }

  function plaque(name: string, auxEntry: GbCatalogEntry, content: string, dir: Direction, box: Box, font: number, limited = false) {
    const paper = auxEntry.variant === 'school' && doc.palette === 'fluorescent' ? C.fluorescentYellowGreen : C.white
    border(name, box, paper, C.black, font * .1, font * .1, font * .4)
    const rows = linesOf(content, 3)
    const padding = limited ? Math.min(font * .45, box.width * .11) : font * .45
    const inner = inset(box, padding)
    const total = rows.length + (auxEntry.direction ? .8 : 0)
    const size = Math.min(font, inner.height / total)
    const icon = auxEntry.id === entry.id ? symbol : auxEntry.symbol
    if (icon) {
      const middle = auxEntry.variant === 'tractor' ? { ...inner, width: inner.width * .5 } : inner
      pictogram(name + '图形', icon, middle, C.black)
      if (auxEntry.variant === 'tractor') pictogram(name + '拖拉机', 'gb-tractor', { ...middle, x: middle.x + middle.width }, C.black)
    }
    if (auxEntry.direction) direction(name + '箭头', dir, { ...inner, y: inner.y + inner.height * (content ? .55 : 0), height: inner.height * (content ? .45 : 1) }, C.black)
    const textHeight = inner.height * (auxEntry.direction ? .56 : 1) / rows.length
    rows.forEach((row, index) => numberWithUnit(name + '内容 ' + (index + 1), row, { ...inner, y: inner.y + index * textHeight, height: textHeight }, size, C.black))
  }

  function generalPlate() {
    const limit = Math.min(m.inset, height * .15)
    const box = inset(p, limit)
    const right = entry.direction ? h * 1.4 : 0
    const content = { ...box, width: box.width - right }
    const rows = linesOf(doc.text)
    const header = doc.english ? m.latinHeight + h * .25 : 0
    const extra = entry.value ? Math.min(h * 1.23, box.height * .28) : 0
    const graphicH = symbol || mark || layout === 'start-end' ? Math.min(1.6 * h, box.height * (doc.text ? .44 : .84)) : 0
    border('底板', p, background, frame)
    if (layout === 'start-end') {
      const graphic = { ...content, height: graphicH }
      if (doc.route) routeShield('高速公路编号', doc.route, centered(graphic, Math.min(2.5 * h, graphic.width), graphicH), true)
      else pictogram('高速公路', 'gb-expressway-icon', graphic)
      if (variant === 'end') {
        bar('终点斜线', w * .43, y + graphicH * .95, w * .57, y + graphicH * .15, graphicH * .065, C.red)
      }
    } else if (mark === 'priority') {
      const graphic = centered(box, Math.min(box.width, box.height))
      direction('先行方向', 'up', { ...graphic, width: graphic.width / 2 })
      direction('对向来车', 'down', { ...graphic, width: graphic.width / 2, x: graphic.x + graphic.width / 2 }, C.red)
    } else if (variant === 'crosswalk') {
      const graphic = centered(box, Math.min(box.width, box.height))
      path('白三角', graphic, 'M50 1L100 92H0Z', C.white)
      pictogram('人行横道', 'crosswalk', { ...graphic, y: graphic.y + graphic.height * .29, height: graphic.height * .54 }, C.black)
    } else if (symbol) {
      const mainGraphic = variant === 'seatbelt' ? height - 2 * limit - 1.35 * h : graphicH
      const graphic = doc.text ? { ...content, height: mainGraphic } : { ...content, height: box.height - extra }
      if (variant === 'identification') rect('识别图形白底', inset(graphic, graphic.height * .055), C.white)
      const symbolColor = variant === 'identification' ? C.black : ink
      pictogram('主图形', symbol, graphic, symbolColor)
    }
    const titleGraphic = variant === 'seatbelt' ? height - 2 * limit - 1.35 * h : graphicH
    const top = content.y + (doc.text ? titleGraphic : 0)
    const rowHeight = Math.max(h * .15, (box.height - titleGraphic - extra - header) / rows.length)
    rows.forEach((row, index) => {
      const routeOffset = doc.route && layout !== 'start-end' ? Math.min(w * .34, gbTextWidth(doc.route, h) + .5 * h) : 0
      if (routeOffset && index === 0) routeShield('道路编号', doc.route, { x: content.x, y: top + .1 * h, width: routeOffset * .86, height: h * .92 }, category !== 'road-guide')
      label('正文 ' + (index + 1), row, { x: content.x + routeOffset, y: top + index * rowHeight, width: content.width - routeOffset, height: rowHeight }, Math.min(h, rowHeight * .88))
    })
    if (layout === 'boundary') bar('分界线', box.x, box.y + box.height / 2, box.x + box.width, box.y + box.height / 2, c * .7, ink)
    label('第二语言', doc.english, { ...content, y: y + height - limit - extra - header, height: header }, m.latinHeight)
    if (extra) numberWithUnit('数值', value, { ...content, y: y + height - limit - extra, height: extra }, Math.min(h, extra * .85))
    if (right) drawArrow('导向箭头', { ...box, x: box.x + box.width - right, width: right })
  }

  if (layout === 'triangle' || layout === 'slope' || layout === 'yield') {
    triangularPlate(layout === 'yield')
  } else if (layout === 'stop') {
    nodes.push(shape('停牌外框', 0, 0, w, height, C.white, { kind: 'octagon' }))
    nodes.push(shape('停牌红底', c, c, w - 2 * c, height - 2 * c, C.red, { kind: 'octagon' }))
    label('停车让行文字', doc.text, inset(p, w * .2), w * .57, C.white)
  } else if (layout === 'prohibited' || layout === 'restriction' || layout === 'release' || layout === 'mandatory') {
    circlePlate(p)
  } else if (layout === 'zone') {
    border('区域禁令底板', p, C.white, C.black)
    const diameter = Math.min(w * .77, height * .59)
    circlePlate({ x: (w - diameter) / 2, y: height * .09, width: diameter, height: diameter }, variant === 'release')
    label('区域文字', doc.text, { x: 0, y: height * .69, width: w, height: height * .24 }, height * .154, C.black)
    if (variant === 'release') {
      for (let stripe = 0; stripe < 5; stripe++) {
        const offset = w * (.025 + stripe * .024)
        bar('全板解除斜杠 ' + stripe, b + c + offset, height - b - c - 7, w - b - c - w * .12 + offset, b + c + 7, w * .011, C.black)
      }
    }
  } else if (layout === 'crossbuck') {
    path('铁路交叉底形', p, 'M0 15L10 0L50 38L90 0L100 15L62 50L100 85L90 100L50 62L10 100L0 85L38 50Z', C.white)
    path('铁路交叉端部', p, 'M0 15L10 0L24 13L14 28Z M76 13L90 0L100 15L86 28Z M0 85L14 72L24 87L10 100Z M86 72L100 85L90 100L76 87Z', C.red)
  } else if (layout === 'chevron') {
    rect('线形诱导底板', p, C.blue)
    const mirrored = doc.direction === 'left' || doc.direction === 'up-left'
    pictogram('折线箭', 'gb-chevron', p, C.white, mirrored)
  } else if (layout === 'flood-gauge') {
    path('积水标尺底板', p, 'M0 100V5.13A50 5.13 0 0 1 100 5.13V100Z', background)
    label('量程单位', doc.text, { x: 0, y: 100, width: w, height: 100 }, 86, C.black)
    for (let index = 0; index <= 15; index++) {
      const level = 1700 - index * 100
      const major = index % 5 === 0
      const length = major ? 100 : 36
      rect('刻度 ' + index, { x: w - length, y: level, width: length, height: major ? 9 : 5 }, C.black)
      if (index > 0 && major) label('水深 ' + index, String(index / 10), { x: 5, y: level - 35, width: 90, height: 70 }, 63, C.black)
    }
  } else if (variant === 'rail-stripes') {
    rect('斜杠符号底板', p, C.white)
    const count = Math.min(3, Math.max(1, Math.ceil((parseFloat(doc.value) || 50) / 50)))
    for (let i = 0; i < count; i++) {
      const box = { ...p, y: height * (.29 + i * .17), height: height * .16 }
      path('道口斜杠 ' + i, box, 'M0 0L100 63V100L0 37Z', C.red)
    }
  } else if (variant === 'advisory') {
    border('建议速度底板', p, background, C.black)
    numberWithUnit('建议速度', /^\d+(?:\.\d+)?$/.test(value) ? value + ' km/h' : value, inset(p, .26 * h), h, C.black)
  } else if (layout === 'auxiliary') {
    plaque('辅助牌', entry, doc.text, doc.direction, p, h)
  } else if (layout === 'notice' && variant === 'vertical') {
    border('底板', p, background, frame)
    Array.from(doc.text.replace(/\s/g, '')).forEach((item, index) => {
      label('告示文字 ' + index, item, { x: .15 * h, y: .68 * h + index * h * 1.13, width: w - .3 * h, height: h }, h)
    })
  } else if (layout === 'notice' && (variant === 'no-phone' || variant === 'no-litter')) {
    border('底板', p, background, frame)
    const color = variant === 'no-phone' ? C.red : C.black
    const circle = centered({ ...p, x: m.inset * .5, width: 1.55 * h }, 1.47 * h)
    const ring = shape('禁止圈', circle.x, circle.y, circle.width, circle.height, 'transparent',
      { kind: 'ellipse', stroke: color, strokeWidth: circle.width * .077 })
    nodes.push(ring)
    const graphic = inset(circle, circle.width * .14)
    if (variant === 'no-phone') {
      path('手持电话', graphic,
        'M38 9H44V25H59Q69 25 69 35V89H31V35Q31 25 38 25Z M38 34V50H62V34Z M37 57H43V63H37Z M47 57H53V63H47Z M57 57H63V63H57Z M37 67H43V73H37Z M47 67H53V73H47Z M57 67H63V73H57Z M37 77H43V83H37Z M47 77H53V83H47Z M57 77H63V83H57Z',
        C.black)
    } else {
      pictogram('车窗', 'gb-car-side', graphic)
      path('扔弃物', graphic, 'M55 43L66 38L73 51L62 58Z M77 58L88 53L94 66L83 71Z', C.black)
    }
    bar('禁止线', circle.x + circle.width * .15, circle.y + circle.height * .15, circle.x + circle.width * .85, circle.y + circle.height * .85, circle.width * .077, color)
    const rows = linesOf(doc.text, 3)
    const lineHeight = (height - 2 * m.inset) / rows.length
    rows.forEach((row, index) => label('告示文字 ' + index, row, { x: 2.1 * h, y: m.inset + index * lineHeight, width: w - 2.55 * h, height: lineHeight }, h))
  } else if (variant === 'lane-control') {
    border('底板', p, background, frame)
    label('告示标题', doc.text.replace(/\r?\n/g, ' '), { x: m.inset, y: h * .5, width: w - 2 * m.inset, height: h }, h)
    for (const [index, signal] of ['车道开放', '车道关闭', '向右换道'].entries()) {
      const tile = { x: m.inset, y: h * (1.8 + index * 1.52), width: 1.19 * h, height: 1.19 * h }
      rect('信号底色 ' + index, tile, C.black)
      if (index === 1) path('红叉', inset(tile, h * .1), 'M5 18L18 5L50 37L82 5L95 18L63 50L95 82L82 95L50 63L18 95L5 82L37 50Z', C.red)
      else direction('车道灯 ' + index, index === 0 ? 'down' : 'down-right', tile, index === 0 ? C.green : C.white)
      label('灯号说明 ' + index, signal, { x: tile.x + 1.55 * h, y: tile.y, width: w - tile.x - 2 * h, height: tile.height }, h, ink, 'left')
    }
  } else if (layout === 'distance' || layout === 'stack') {
    border('底板', p, background, frame)
    const headerHeight = doc.route ? 1.4 * h : 0
    if (doc.route) routeShield('道路编号', doc.route, { x: (w - 2.25 * h) / 2, y: m.inset * .72, width: 2.25 * h, height: 1.16 * h }, category === 'expressway')
    const rows = layout === 'stack' && category === 'expressway' ? doc.rows.slice(0, 2) : doc.rows
    rows.forEach((row, index) => {
      const top = y + m.inset + headerHeight + index * (h + m.rowGap)
      const indent = symbol || layout === 'stack' ? h * 1.25 : 0
      const distanceWidth = Math.max(1.65 * h, ...rows.map((item) => quantityWidth(item.distance, h)))
      if (layout === 'stack') direction('方向 ' + index, row.direction, { x: m.inset, y: top, width: h * .88, height: h })
      if (symbol) pictogram('地点图形 ' + index, symbol, { x: m.inset, y: top, width: h * .85, height: h })
      label('地点 ' + (index + 1), row.name, { x: m.inset + indent, y: top, width: w - 2 * m.inset - indent - distanceWidth - h * .35, height: h }, h, ink, 'left')
      numberWithUnit('距离 ' + (index + 1), row.distance, { x: w - m.inset - distanceWidth, y: top, width: distanceWidth, height: h }, h, ink, 'right')
      if (layout === 'stack' && index < rows.length - 1) bar('行间分隔 ' + index, b + c, top + h + m.rowGap / 2, w - b - c, top + h + m.rowGap / 2, c * .7, frame)
    })
  } else if (layout === 'gantry') {
    const laneWidth = w / doc.lanes.length
    doc.lanes.forEach((lane, index) => {
      const box = { x: index * laneWidth + h * .08, y, width: laneWidth - h * .16, height }
      border('车道面板 ' + index, box, background, frame)
      label('车道目的地 ' + index, lane.name, { ...inset(box, h * .38), height: h * 1.1 }, h)
      direction('车道方向 ' + index, lane.direction, { ...box, y: y + h * 2.55, height: h * .95 })
      if (lane.value) {
        const size = h * .98
        nodes.push(badge('车道限速 ' + index, 'gb-limit', lane.value, box.x + (box.width - size) / 2, y + h * 1.55, size, size, C.white, C.black, undefined, C.red))
      }
    })
  } else if (layout === 'junction') {
    border('底板', p, background, frame)
    if (symbol) pictogram('交叉路口示意', symbol, { ...p, y: y + h * .6, height: height - h * 1.2 })
    const corner = (w - 2.7 * h) / 2
    const positions = [
      { x: (w - corner) / 2, y: y + m.inset, width: corner, height: h },
      { x: m.inset, y: y + height * .64, width: corner - m.inset, height: h },
      { x: w - corner, y: y + height * .64, width: corner - m.inset, height: h },
    ]
    doc.rows.slice(0, 3).forEach((row, index) => label('路口地点 ' + index, row.name, positions[index], h))
  } else if (layout === 'shield') {
    routeShield('道路编号', doc.route, { ...p, height: doc.text ? height * .72 : height }, category === 'expressway')
    if (doc.text) {
      rect('命名底板', { ...p, y: height * .73, height: height * .27 }, background, R * .38)
      label('公路名称', doc.text, { ...p, y: height * .73, height: height * .27 }, h * .65)
    }
  } else if (layout === 'street' && variant === 'house-numbers') {
    border('底板', p, background, frame)
    const inner = inset(p, m.inset / 2)
    label('路名', doc.text, { ...inner, y: inner.y - h * .1, height: inner.height * .46 }, h)
    label('路名拼音', doc.english, { ...inner, y: inner.y + inner.height * .42, height: inner.height * .28 }, m.latinHeight)
    label('起端门牌号', doc.route || '1', { ...inner, width: inner.width * .4, y: inner.y + inner.height * .72, height: inner.height * .28 }, h * .48, ink, 'left')
    label('末端门牌号', doc.exit || '128', { ...inner, x: inner.x + inner.width * .6, width: inner.width * .4, y: inner.y + inner.height * .72, height: inner.height * .28 }, h * .48, ink, 'right')
  } else if (layout === 'vertical') {
    border('底板', p, background, frame)
    Array.from(doc.text).forEach((item, index) => label('路名字 ' + index, item, { x: 0, y: m.inset + h * .2 + index * h * 1.2, width: w, height: h }, h))
  } else if (layout === 'post' || layout === 'hectometer') {
    if (layout === 'hectometer') {
      ellipse('百米牌底', p, C.green)
      label('百米数', doc.value, { ...p, height: height * .63 }, height * .51, C.white)
      label('公里数', doc.exit, { ...p, y: height * .6, height: height * .31 }, height * .167, C.white)
    } else {
      if (category === 'expressway') {
        const postFace = (name: string, box: Box, r: number, fill: string) => {
          const { width, height } = box
          const pts: Point[] = [[0, 0], [width, 0], [width, height * .66], [width * .76, height], [width * .24, height], [0, height * .66]]
          path(name, box, roundedPolygon(box, pts, r), fill)
        }
        postFace('里程牌底板', p, R, background)
        postFace('里程牌边框', inset(p, b), R - b, frame)
        postFace('里程牌内底', inset(p, b + c), R - b - c, background)
        label('公里桩号', doc.value ? 'K' + doc.value.replace(/^K/i, '') : '', { x: w * .09, y: 0, width: w * .82, height: height * .62 }, height * .48)
        label('路线编号 / 名称', doc.route || doc.text, { x: w * .22, y: height * .58, width: w * .56, height: height * .3 }, height * .22)
      } else {
        border('里程牌底板', p, background, frame)
        if (doc.route) routeShield('路线编号', doc.route, { x: w * .16, y: height * .61, width: w * .68, height: height * .31 }, false)
        label('公里桩号', doc.value, doc.route ? inset({ ...p, height: height * .6 }, b + c) : inset(p, b + c), height * .44)
      }
    }
  } else if (layout === 'exit-tab' || layout === 'exit') {
    const tabWidth = layout === 'exit-tab' ? w : Math.min(w, Math.max(2.55 * h, gbTextWidth(doc.exit, h * .68) + 1.5 * h))
    if (layout === 'exit') border('底板', p, background, frame)
    const tabBox = { x: w - tabWidth, y: 0, width: tabWidth, height: layout === 'exit-tab' ? height : m.tabHeight + b + c }
    border('出口角标底板', tabBox, background, frame)
    label('出口字样', '出口', { ...tabBox, x: tabBox.x + h * .24, width: h * .89 }, h * .44)
    label('出口编号', doc.exit, { ...tabBox, x: tabBox.x + h * 1.11, width: tabWidth - h * 1.35 }, h * .7)
    if (layout === 'exit') {
      const box = inset(p, m.inset)
      const arrowBox = { x: box.x + box.width - 1.28 * h, y: box.y, width: 1.28 * h, height: box.height }
      if (variant === 'exit-only') rect('直出车道黄底', inset(arrowBox, h * .02), C.yellow)
      drawArrow('出口箭头', arrowBox, variant === 'exit-only' ? C.black : ink)
      let top = box.y
      if (doc.route) {
        routeShield('出口道路编号', doc.route, { x: box.x, y: top, width: Math.max(1.9 * h, gbTextWidth(doc.route, h)), height: h }, !/^S\d{3,}$/i.test(doc.route))
        top += 1.25 * h
      }
      const textBox = { x: box.x, y: top, width: box.width - 1.55 * h, height: h }
      label('出口目的地', doc.text, textBox, h, ink, 'left')
      label('目的地拼音', doc.english, { ...textBox, y: top + h * 1.05, height: h * .62 }, m.latinHeight, ink, 'left')
      if (entry.value) numberWithUnit('出口距离', value, { ...textBox, y: box.y + box.height - h, height: h }, h, ink, 'left')
    }
  } else if (layout === 'entrance') {
    border('蓝底预告牌', p, C.blue, C.white)
    const inner = inset(p, m.inset * .75)
    const greenBox = { ...inner, width: inner.width - 1.42 * h }
    border('高速绿底嵌牌', greenBox, C.green, C.white)
    if (doc.route) routeShield('高速公路编号', doc.route, { x: greenBox.x + h * .28, y: greenBox.y + h * .28, width: Math.min(greenBox.width - h * .56, Math.max(2 * h, gbTextWidth(doc.route, h))), height: h }, true)
    const names = variant === 'two' ? doc.rows.slice(0, 2) : doc.rows.slice(0, 1)
    names.forEach((row, index) => label('入口地点 ' + index, row.name, { x: greenBox.x + h * .3, width: greenBox.width - h * .6, y: greenBox.y + h * (doc.route ? 1.37 : .5) + index * h * 1.16, height: h }, h, C.white))
    direction('入口方向', doc.direction, { ...inner, x: inner.x + inner.width - h * 1.35, width: h * 1.35 }, C.white)
  } else if (layout === 'service') {
    border('底板', p, background, frame)
    const inner = inset(p, b + c)
    const slots = doc.facilities.length
    const bandHeight = slots ? h * 1.42 : 0
    const size = Math.min(h * 1.15, inner.width / Math.max(1, slots) * .88)
    if (slots) {
      const band = { ...inner, height: bandHeight }
      rect('服务设施白底', band, C.white, R * .24)
      rect('服务设施白底直边', { ...band, y: band.y + band.height / 2, height: band.height / 2 }, C.white)
    }
    doc.facilities.forEach((id, index) => {
      const box = { x: inner.x + (index + .5) * inner.width / slots - size / 2, y: inner.y + (bandHeight - size) / 2, width: size, height: size }
      pictogram('设施图形 ' + index, id, box, background)
    })
    const body = { x: inner.x + h * .34, y: inner.y + bandHeight, width: inner.width - h * .68, height: inner.height - bandHeight }
    const side = Math.min(body.width * .48, Math.max(h * 1.42, quantityWidth(value, h) + h * 1.3))
    label('设施名称', doc.text, { ...body, width: body.width - side, height: body.height * (doc.english ? .67 : 1) }, h, ink, 'left')
    label('第二语言', doc.english, { ...body, y: body.y + body.height * .63, width: body.width - side, height: body.height * .34 }, m.latinHeight, ink, 'left')
    if (entry.direction) direction('设施方向', doc.direction, { ...body, x: body.x + body.width - h, width: h })
    numberWithUnit('设施距离', value, { ...body, x: body.x + body.width - side, width: side - h * 1.1 }, h, ink, 'right')
  } else if (layout === 'detour' || layout === 'dead-end') {
    border('底板', p, background, frame)
    const inner = inset(p, w * .16)
    if (layout === 'dead-end') {
      path('断头路道路', inner, 'M38 100V23H62V100Z', C.white)
      path('断头路封闭端', inner, 'M20 9H80V27H20Z', C.red)
    } else {
      path('道路底图', inner, 'M0 18H100V34H0Z M0 72H100V88H0Z M18 0H34V100H18Z M72 0H88V100H72Z', C.white)
      const d = doc.direction === 'left' ? 'M74 4H86V84H13V95L0 78L13 61V72H74Z' : 'M14 4H26V72H87V61L100 78L87 95V84H14Z'
      path('绕行路径', inner, d, C.black)
    }
  } else if (layout === 'lane') {
    border('车道底板', p, background, frame, c)
    const inner = inset(p, Math.min(w, height) * .1)
    if (symbol) {
      pictogram('车辆图形', symbol, { ...inner, height: inner.height * .59 })
      label('车道文字', doc.text, { ...inner, y: inner.y + inner.height * .52, height: inner.height * .27 }, Math.min(h, height * .19))
      direction('车道方向', doc.direction, { ...inner, y: inner.y + inner.height * .82, height: inner.height * .26 })
      if (entry.id === 'mandatory-30') label('载客人数', doc.value || '2+', { ...inner, width: inner.width * .28, height: inner.height * .5 }, height * .14)
    } else {
      drawArrow('车道箭头', inner)
    }
  } else {
    generalPlate()
  }

  if (doc.auxiliary && m.plaqueHeight) {
    const aux = gbCatalogById.get(doc.auxiliary.entryId)!
    plaque('下挂辅助牌', aux, doc.auxiliary.text, doc.auxiliary.direction,
      { x: 0, y: m.heightMm - m.plaqueHeight, width: w, height: m.plaqueHeight }, m.plaqueH, true)
  }
  if (dimensions) {
    const shade = '#24758c'
    const plateWidth = m.widthMm
    const plateHeight = m.heightMm
    const offset = m.pad * .43
    const thick = Math.max(2, m.pad * .017)
    const size = m.pad * .24
    const tick = offset * .21
    const lengthLabel = `${mm(plateWidth)} × ${mm(plateHeight)} mm`
    const details = `h ${m.h}  ·  c ${mm(m.c)}  ·  b ${mm(m.b)}  ·  R ${mm(m.R)} mm`
    const captionWidth = Math.min(plateWidth + 1.8 * m.pad, Math.max(plateWidth, gbTextWidth(details, size)))
    rect('工程标注底纸', { x: -m.pad, y: -m.pad, width: m.canvasWidthMm, height: m.canvasHeightMm }, C.white)
    nodes.unshift(nodes.pop()!)
    const yLine = -offset
    bar('外廓尺寸线', 0, yLine, plateWidth, yLine, thick, shade)
    bar('左界线', 0, -tick, 0, yLine - tick, thick, shade)
    bar('右界线', plateWidth, -tick, plateWidth, yLine - tick, thick, shade)
    bar('高度尺寸线', plateWidth + offset, 0, plateWidth + offset, plateHeight, thick, shade)
    bar('上界线', plateWidth + tick, 0, plateWidth + offset + tick, 0, thick, shade)
    bar('下界线', plateWidth + tick, plateHeight, plateWidth + offset + tick, plateHeight, thick, shade)
    const titleWidth = Math.min(plateWidth + 1.8 * m.pad, Math.max(plateWidth, gbTextWidth(lengthLabel, size)))
    label('外廓尺寸 mm', lengthLabel, { x: (plateWidth - titleWidth) / 2, y: -m.pad * .86, width: titleWidth, height: size }, size, shade)
    label('工程参数', details, { x: (plateWidth - captionWidth) / 2, y: plateHeight + offset, width: captionWidth, height: size }, size, shade)
  }

  const scale = m.svgPerMm
  return {
    ...createDocument(doc.name, 'gb5768'),
    id: doc.id,
    width: m.width,
    height: m.height,
    boardStyle: { color: 'transparent', radius: 0, border: 'none' as const, borderColor: C.white },
    nodes: nodes.map((node) => {
      const scaled = { ...node, x: (node.x + m.pad) * scale, y: (node.y + m.pad) * scale, width: node.width * scale, height: node.height * scale }
      if (scaled.type === 'text') scaled.fontSize *= scale
      if (scaled.type === 'shape') {
        if (scaled.radius !== undefined) scaled.radius *= scale
        if (scaled.strokeWidth !== undefined) scaled.strokeWidth *= scale
      }
      return scaled
    }),
  }
}
