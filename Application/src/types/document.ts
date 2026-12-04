import { z } from 'zod'

export const standardSchema = z.enum(['gb5768', 'shanghai-metro', 'mtr', 'jr', 'minecraft', 'custom'])
export const themeSchema = z.enum(['modern', 'minecraft'])
export const resolutionSchema = z.union([z.literal(64), z.literal(128), z.literal(256), z.literal(512)])
export const textureNames = ['pale_planks', 'pale_stone_bricks', 'pale_stone', 'pale_cobblestone', 'pale_dirt', 'asphalt'] as const
export const textureLabels: Record<(typeof textureNames)[number], string> = {
  pale_planks: '苍白橡木板', pale_stone_bricks: '石砖', pale_stone: '浅色石材',
  pale_cobblestone: '圆石', pale_dirt: '浅色泥土', asphalt: '沥青',
}
export const colorSchema = z.string().regex(/^#(?:[a-f\d]{3,4}|[a-f\d]{6}|[a-f\d]{8})$|^transparent$/i)
export const boardSchema = z.object({
  color: colorSchema,
  radius: z.number().nonnegative(),
  border: z.enum(['none', 'single', 'double']),
  borderColor: colorSchema,
  texture: z.enum(textureNames).optional(),
  textureOpacity: z.number().min(0).max(1).optional(),
  mosaic: z.boolean().optional(),
})
export const directions = [
  'up', 'down', 'left', 'right', 'up-left', 'up-right', 'down-left', 'down-right',
  'left-right', 'up-down', 'turn-left', 'turn-right', 'u-turn', 'split', 'merge', 'roundabout',
] as const
export const badgeKinds = [
  'gb-expressway', 'gb-national', 'gb-provincial', 'gb-county', 'gb-road', 'gb-exit',
  'gb-limit', 'gb-end-limit', 'gb-min-speed', 'gb-height-limit', 'gb-weight-limit', 'gb-width-limit', 'gb-axle-limit',
  'metro-line', 'sh-line-block', 'exit-sign', 'mtr-exit', 'mtr-platform-circle', 'jr-station-code', 'platform',
] as const
export const badgeKindLabels: Record<(typeof badgeKinds)[number], string> = {
  'gb-expressway': '国标高速编号 (G/S)',
  'gb-national': '国道编号 (红底)',
  'gb-provincial': '省道编号 (黄底)',
  'gb-county': '县道编号 (白底)',
  'gb-road': '通用道路编号',
  'gb-exit': '高速出口小牌',
  'gb-limit': '国标最高限速',
  'gb-end-limit': '国标解除限速',
  'gb-min-speed': '国标最低限速',
  'gb-height-limit': '国标限制高度',
  'gb-weight-limit': '国标限制质量',
  'gb-width-limit': '国标限制宽度',
  'gb-axle-limit': '国标限制轴重',
  'metro-line': '地铁线路徽标',
  'sh-line-block': '上海地铁号线牌',
  'exit-sign': '上海地铁出口牌',
  'mtr-exit': 'MTR 港铁出口牌',
  'mtr-platform-circle': 'MTR 圆形月台号',
  'jr-station-code': 'JR 东日本站号框',
  platform: 'JR 番线号牌',
}

const base = z.object({
  id: z.string().min(1), name: z.string(), x: z.number(), y: z.number(),
  width: z.number().positive(), height: z.number().positive(), rotation: z.number().default(0),
  visible: z.boolean().default(true), locked: z.boolean().default(false),
  opacity: z.number().min(0).max(1).default(1), groupId: z.string().optional(),
})
const filled = base.extend({ color: colorSchema })
export const richRunSchema = z.object({
  text: z.string(), color: colorSchema.optional(), bold: z.boolean().optional(),
  italic: z.boolean().optional(), underline: z.boolean().optional(), strikethrough: z.boolean().optional(),
})
const text = filled.extend({
  type: z.literal('text'), content: z.string(), secondary: z.string().optional(), ruby: z.string().optional(),
  font: z.string(), fontSize: z.number().positive(), align: z.enum(['left', 'center', 'right']),
  bold: z.boolean().optional(), italic: z.boolean().optional(), underline: z.boolean().optional(),
  strikethrough: z.boolean().optional(), shadow: z.boolean().optional(), vertical: z.boolean().optional(),
  outline: z.union([colorSchema, z.literal('auto')]).optional(),
  letterSpacing: z.number().optional(), lineHeight: z.number().positive().optional(),
  runs: z.array(richRunSchema).optional(),
})
const shape = filled.extend({
  type: z.literal('shape'), kind: z.enum(['rect', 'ellipse', 'line', 'triangle', 'inverted-triangle', 'octagon', 'double-border', 'path']),
  path: z.string().regex(/^[Mm][MmZzLlHhVvCcSsQqTtAaEe\d.,+\-\s]+$/).optional(),
  radius: z.number().nonnegative().optional(), stroke: colorSchema.optional(),
  strokeWidth: z.number().nonnegative().optional(), dashed: z.boolean().optional(),
})
const arrow = filled.extend({
  type: z.literal('arrow'), direction: z.enum(directions), style: standardSchema,
})
const badge = filled.extend({
  type: z.literal('badge'), kind: z.enum(badgeKinds),
  label: z.string(), detail: z.string().optional(), background: colorSchema, accent: colorSchema.optional(), threeLetter: z.string().optional(),
})
const stationStrip = filled.extend({
  type: z.literal('station-strip'), previous: z.string(), current: z.string(), next: z.string(),
  previousEn: z.string().optional(), nextEn: z.string().optional(),
  variant: z.enum(['metro', 'jr-band']).optional(),
  lineColor: colorSchema, accentColor: colorSchema.optional(),
  transferColors: z.array(colorSchema).optional(),
})
const pictogram = filled.extend({
  type: z.literal('pictogram'), symbol: z.string(),
  frame: z.enum(['none', 'square', 'circle']).default('none'), background: colorSchema.optional(),
  mirror: z.boolean().optional(),
})
const image = base.extend({
  type: z.literal('image'),
  source: z.string().regex(/^(?:data:image\/(?:png|svg\+xml);base64,[a-z\d+/]+=*|\/textures\/(?:arrows|roads|backgrounds)\/[a-z\d_]+\.png)$/i),
})
const pattern = filled.extend({ type: z.literal('mc-pattern'), pattern: z.string(), outline: z.union([colorSchema, z.literal('auto')]).optional() })
export const sceneNodeSchema = z.discriminatedUnion('type', [text, shape, arrow, badge, stationStrip, pictogram, image, pattern])
export const documentSchema = z.object({
  version: z.literal(2), id: z.string().min(1), name: z.string().min(1), standard: standardSchema,
  canvasMode: z.enum(['normal', 'minecraft']), renderTheme: themeSchema,
  width: z.number().int().min(1).max(16384), height: z.number().int().min(1).max(16384),
  blocksWidth: z.number().int().min(1).max(16), blocksHeight: z.number().int().min(1).max(16),
  pixelsPerBlock: resolutionSchema, boardStyle: boardSchema,
  templateBinding: z.object({
    templateId: z.string(),
    params: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])),
    lockedLayout: z.boolean(),
    offsetX: z.number().optional(),
    offsetY: z.number().optional(),
  }).optional(),
  nodes: z.array(sceneNodeSchema),
}).refine((doc) => new Set(doc.nodes.map(({ id }) => id)).size === doc.nodes.length, {
  message: '图层 ID 重复', path: ['nodes'],
})

export type StandardId = z.infer<typeof standardSchema>
export type CanvasUnit = 'px' | 'block'
export type RenderTheme = z.infer<typeof themeSchema>
export type BoardStyle = z.infer<typeof boardSchema>
export type SignDocument = z.infer<typeof documentSchema>
export type SceneNode = z.infer<typeof sceneNodeSchema>
export type NodeOf<T extends SceneNode['type']> = Extract<SceneNode, { type: T }>
export type RichRun = z.infer<typeof richRunSchema>
export type Direction = z.infer<typeof arrow>['direction']
export type BadgeKind = z.infer<typeof badge>['kind']
export type NodeBounds = Pick<SceneNode, 'x' | 'y' | 'width' | 'height'>
export type TemplateParams = NonNullable<SignDocument['templateBinding']>['params']

export const standardNames: Record<StandardId, string> = {
  gb5768: 'GB 5768 道路标志', 'shanghai-metro': '上海地铁', mtr: '港铁 MTR',
  jr: 'JR 日本铁道', minecraft: 'Minecraft', custom: '自定义',
}

export function createDocument(name = '未命名导视牌', standard: StandardId = 'custom'): SignDocument {
  const minecraft = standard === 'minecraft'
  return {
    version: 2, id: crypto.randomUUID(), name, standard,
    canvasMode: minecraft ? 'minecraft' : 'normal',
    renderTheme: minecraft ? 'minecraft' : 'modern',
    width: minecraft ? 384 : 960, height: minecraft ? 128 : 480,
    blocksWidth: 3, blocksHeight: 1, pixelsPerBlock: 128,
    boardStyle: { color: '#253042', radius: 0, border: 'none', borderColor: '#ffffff' },
    nodes: [],
  }
}

export function canvasSize(doc: SignDocument) {
  return doc.canvasMode === 'minecraft'
    ? { width: doc.blocksWidth * doc.pixelsPerBlock, height: doc.blocksHeight * doc.pixelsPerBlock }
    : { width: doc.width, height: doc.height }
}

export function resizeBlockEdge(doc: SignDocument, edge: 'top' | 'right' | 'bottom' | 'left', delta: -1 | 1) {
  const horizontal = edge === 'left' || edge === 'right'
  const blocks = horizontal ? 'blocksWidth' : 'blocksHeight'
  const size = horizontal ? 'width' : 'height'
  const nextBlocks = doc[blocks] + delta
  const nextSize = Math.round(doc[size] * nextBlocks / doc[blocks])
  if (nextBlocks < 1 || nextBlocks > 16 || nextSize < 1 || nextSize > 16384) return
  const shift = nextSize - doc[size]
  doc[blocks] = nextBlocks
  doc[size] = nextSize
  if (edge === 'left' || edge === 'top') {
    const axis = horizontal ? 'x' : 'y'
    for (const node of doc.nodes) node[axis] += shift
    const binding = doc.templateBinding
    if (binding?.lockedLayout) {
      const offset = horizontal ? 'offsetX' : 'offsetY'
      binding[offset] = (binding[offset] ?? 0) + shift
    }
  }
}

export function nodeBase(name: string, bounds: NodeBounds, id = crypto.randomUUID() as string) {
  return { id, name, ...bounds, rotation: 0, visible: true, locked: false, opacity: 1 }
}
