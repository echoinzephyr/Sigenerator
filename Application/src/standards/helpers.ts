import { directions, nodeBase, type BoardStyle, type Direction, type NodeOf, type SceneNode, type StandardId } from '../types/document'
import { directionLabels } from './arrows'
import { linesBySystem } from '../studio/data/stationDatabase'

export interface TemplateField {
  key: string
  label: string
  value: string | boolean
  options?: { value: string; label: string }[]
}

export interface Template {
  id: string
  name: string
  category?: string
  standard: Exclude<StandardId, 'custom'>
  size: [number, number]
  board: BoardStyle
  fields: TemplateField[]
  layout: (params: Record<string, string>) => SceneNode[]
  boardOverrides?: (params: Record<string, string>) => Partial<BoardStyle>
}

export const C = {
  white: '#ffffff',
  black: '#171717',
  yellow: '#ffd100',
  warnYellow: '#f5c400',
  red: '#d6000f',
  natRed: '#c8102e',
  green: '#006b44',
  blue: '#005bac',
  brown: '#6b4226',
  navy: '#00204a',
  gray: '#24272c',
  shDark: '#231f20',
  shYellow: '#f8b62d',
  shOutside: '#004ea2',
  shSuburban: '#727171',
  shMark: '#e60012',
  darkJR: '#191a1e',
  greenJR: '#008c3c',
  yellowJR: '#f7d117',
  ink: '#141923',
}

export const shanghaiColors: Record<string, string> = {
  ...Object.fromEntries(linesBySystem('shanghai').map((line) => [line.code, line.color])),
}
export const mtrColors: Record<string, string> = Object.fromEntries(linesBySystem('mtr').map((line) => [line.cn, line.color]))
const jrLines = linesBySystem('jr')
export const jrLineColors: Record<string, string> = Object.fromEntries(jrLines.map((line) => [line.code, line.color]))
export const jrColors: Record<string, string> = {
  ...Object.fromEntries(jrLines.map((line) => [line.cn, line.color])),
  // Keep the names stored by older freeboard templates resolvable.
  中央線: jrLineColors.JC, 総武線: jrLineColors.JB, 横須賀線: jrLineColors.JO,
  JR東日本: jrLineColors.JR, JR西日本: '#0072bc',
}

export const field = (key: string, label: string, value: string): TemplateField => ({ key, label, value })
export const choice = (key: string, label: string, value: string, values: readonly string[], labelMap?: Record<string, string>): TemplateField =>
  ({ key, label, value, options: values.map((option) => ({ value: option, label: labelMap?.[option] ?? option })) })
export const direction = (value: Direction = 'right', key = 'direction', label = '方向') =>
  choice(key, label, value, directions, directionLabels)
export const names = (local: string, english: string) => [field('title', '主标题', local), field('english', '第二语言', english)]
export const board = (color: string, border: BoardStyle['border'] = 'none', radius = 0, borderColor = C.white): BoardStyle =>
  ({ color, radius, border, borderColor })
export const bounds = (name: string, x: number, y: number, width: number, height: number) =>
  nodeBase(name, { x, y, width, height }, name)
export const text = (id: string, content: string, x: number, y: number, width: number, fontSize: number, color = C.white,
  props: Partial<Pick<NodeOf<'text'>, 'align' | 'secondary' | 'ruby' | 'bold' | 'font' | 'outline' | 'letterSpacing' | 'vertical'>> = {}, heightOverride?: number): NodeOf<'text'> =>
  ({ ...bounds(id, x, y, width, heightOverride ?? fontSize * (props.secondary && props.ruby ? 2.15 : props.secondary || props.ruby ? 1.88 : 1.2)),
    type: 'text', content, font: '', fontSize, bold: true, align: 'left', color, ...props })
export const shape = (id: string, x: number, y: number, width: number, height: number, color: string,
  props: Partial<Pick<NodeOf<'shape'>, 'kind' | 'stroke' | 'strokeWidth' | 'dashed' | 'radius'>> = {}): NodeOf<'shape'> =>
  ({ ...bounds(id, x, y, width, height), type: 'shape', kind: 'rect', color, ...props })
export const arrow = (id: string, style: StandardId, dir: string, x: number, y: number, size: number, color = C.white): NodeOf<'arrow'> =>
  ({ ...bounds(id, x, y, size, size), type: 'arrow', style, direction: directions.find((option) => option === dir) ?? 'right', color })
export const badge = (id: string, kind: NodeOf<'badge'>['kind'], label: string, x: number, y: number, width: number, height: number,
  background: string, color = C.white, detail?: string, accent?: string): NodeOf<'badge'> =>
  ({ ...bounds(id, x, y, width, height), type: 'badge', kind, label, detail, background, color, accent })
export const icon = (symbol: string, x: number, y: number, size: number, color = C.white, id = symbol,
  frame: NodeOf<'pictogram'>['frame'] = 'none', background?: string): NodeOf<'pictogram'> =>
  ({ ...bounds(id, x, y, size, size), type: 'pictogram', symbol, frame, background, color })

export const shanghaiLineBadge = (id: string, line: string, x: number, y: number, detailed = false) => {
  const clean = line.trim()
  const bg = Object.hasOwn(shanghaiColors, clean) ? shanghaiColors[clean] : C.blue
  const fg = linesBySystem('shanghai').find(({ code }) => code === clean)?.darkText ? C.black : C.white
  const isNumeric = /^\d+$/.test(clean)
  if (detailed && isNumeric) {
    return badge(id, 'sh-line-block', clean, x, y, 78, 76, bg, fg, '号线')
  }
  return badge(id, 'metro-line', clean, x, y, clean.length > 2 ? 128 : 68, 64, bg, fg)
}

export const shLineBoxRatio = (number: string) => number.length === 1 ? 0.85 : 1

export function parseLines(raw: string, limit = 5) {
  return raw.split(/[,，/\s]+/).map((item) => item.trim()).filter(Boolean).slice(0, limit)
}
