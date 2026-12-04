import { z } from 'zod'
import { pictogramsById } from '../../assets/pictograms'
import { colorSchema, directions, type Direction, type SignDocument } from '../../types/document'
import { GB_SPEED_IDS } from '../../standards/gb5768Spec'
import { gbCatalogById, gbServiceFacilities, type GbCatalogEntry } from '../gbsign/gbCatalog'

export type TransitSystem = 'shanghai' | 'mtr' | 'jr' | 'beijing'

export const transitSystemNames: Record<TransitSystem, string> = {
  shanghai: '上海地铁',
  mtr: '港铁 MTR',
  jr: 'JR 东日本',
  beijing: '北京地铁',
}

export type SignThemeMode = 'dark-blue' | 'light-blue' | 'dark-gray' | 'light-gray' | 'jr-yellow'

export const signThemeLabels: Record<SignThemeMode, { name: string; desc: string; bg: string; fg: string; sub: string; divider: string }> = {
  'dark-blue': { name: '模式A · 经典深蓝', desc: '北京/港铁经典深蓝底', bg: '#092f52', fg: '#ffffff', sub: '#d6e4f2', divider: 'rgba(255,255,255,0.28)' },
  'light-blue': { name: '模式B · 浅色蓝字', desc: '纯白底深蓝字', bg: '#ffffff', fg: '#002538', sub: '#2e5166', divider: 'rgba(0,37,56,0.22)' },
  'dark-gray': { name: '模式C · 现代深灰', desc: '上海地铁 / JR / 启元深灰底', bg: '#231f20', fg: '#ffffff', sub: '#cdd3de', divider: 'rgba(255,255,255,0.25)' },
  'light-gray': { name: '模式D · 现代浅灰', desc: '浅灰白底深灰字', bg: '#f4f5f7', fg: '#1c2026', sub: '#4d5565', divider: 'rgba(28,32,38,0.2)' },
  'jr-yellow': { name: '模式E · JR 出口黄', desc: 'JR 亮黄底黑字', bg: '#f7d117', fg: '#141923', sub: '#2f3542', divider: 'rgba(20,25,35,0.24)' },
}

export type BoardSizePreset = 'auto' | '1x4' | '1x5' | '1x6' | '1x7' | '1x8' | '1x10' | '2x6' | '2x8' | '2x10'

export const boardSizePresets: Record<BoardSizePreset, { label: string; rows: 1 | 2; cols: number; width: number; height: number }> = {
  auto: { label: '自动尺寸', rows: 1, cols: 0, width: 900, height: 160 },
  '1x4': { label: '单层 4 倍 (640×160)', rows: 1, cols: 4, width: 640, height: 160 },
  '1x5': { label: '单层 5 倍 (800×160)', rows: 1, cols: 5, width: 800, height: 160 },
  '1x6': { label: '单层 6 倍 (960×160)', rows: 1, cols: 6, width: 960, height: 160 },
  '1x7': { label: '单层 7 倍 (1120×160)', rows: 1, cols: 7, width: 1120, height: 160 },
  '1x8': { label: '单层 8 倍 (1280×160)', rows: 1, cols: 8, width: 1280, height: 160 },
  '1x10': { label: '单层 10 倍 (1600×160)', rows: 1, cols: 10, width: 1600, height: 160 },
  '2x6': { label: '双层 6 倍 (960×300)', rows: 2, cols: 6, width: 960, height: 300 },
  '2x8': { label: '双层 8 倍 (1280×300)', rows: 2, cols: 8, width: 1280, height: 300 },
  '2x10': { label: '双层 10 倍 (1600×300)', rows: 2, cols: 10, width: 1600, height: 300 },
}

export type GroupAlign = 'left' | 'center' | 'equidistant' | 'right'

export type LineBadgeVariant = 'sh-square' | 'sh-db-line' | 'mtr-pill' | 'jr-code' | 'bj-classic' | 'bj-ribbon'

export const jrTrainTypes = {
  快速: { en: 'Rapid', color: '#c62d34' },
  特急: { en: 'Limited Express', color: '#a82a59' },
  各駅停車: { en: 'Local', color: '#2e6e52' },
  新幹線: { en: 'Shinkansen', color: '#00804b' },
} as const

export type BlockKind =
  | { type: 'line-badge'; system: TransitSystem; variant: LineBadgeVariant; code: string; cn: string; en: string; color: string; threeLetter?: string; textMode?: 'auto' | 'light' | 'dark' }
  | { type: 'arrow'; system: TransitSystem; dir: Direction }
  | { type: 'text'; layout: '1cn-1en' | '1cn-2en' | '2cn-2en' | 'ruby'; cn: string; cn2?: string; en: string; en2?: string; ruby?: string; align: 'left' | 'center' | 'right' }
  | { type: 'exit-badge'; style: 'sh-yellow' | 'sh-db-exit' | 'mtr-yellow' | 'bj-box' | 'bj-long' | 'jr-yellow'; code: string; sub?: string }
  | { type: 'facility'; symbolId: string; frame: 'none' | 'square' | 'color-square'; bgColor?: string }
  | { type: 'divider'; style: 'line' | 'spacer-sm' | 'spacer-md' | 'spacer-lg' }
  | { type: 'ribbon-tag'; label: string; en: string; color: string; textMode?: 'auto' | 'light' | 'dark' }
  | { type: 'mtr-platform-circle'; code: string; color?: string }
  | { type: 'jr-train-type'; service: keyof typeof jrTrainTypes; en?: string; color?: string }
  | { type: 'transfer-walk'; minutes: string; distance: string; color?: string }
  | { type: 'vertical-split'; ratio: 'equal' | 'top-wide' | 'bottom-wide'; topAlign: 'left' | 'center' | 'right'; bottomAlign: 'left' | 'center' | 'right'; topItems: MainSignBlock[]; bottomItems: MainSignBlock[] }
  | { type: 'scale-wrapper'; mode: 'ribbon' | 'center' | 'bottom'; child: MainSignBlock }
  | { type: 'custom-svg'; name: string; dataUrl: string; aspectRatio: number }

export interface MainSignBlock {
  id: string
  kind: BlockKind
}

export interface MainSignGroup {
  id: string
  align: GroupAlign
  items: MainSignBlock[]
}

export interface MainSignFace {
  id: string
  label: string
  topRibbonColor?: string
  groups: MainSignGroup[]
}

export interface MainSignDoc {
  version: 3
  designer: 'mainsign'
  id: string
  name: string
  system: TransitSystem
  sizePreset: BoardSizePreset
  themeMode: SignThemeMode
  dualFace: boolean
  activeFaceIndex: 0 | 1
  faces: [MainSignFace, MainSignFace]
  mcPixelMode?: boolean
}

// ══════════════ 2. Wall Sign Designer (3-Module Vertical Stack) ══════════════
export type WallSpec = 'tall' | 'short-white' | 'short-color' | 'sh-db-strip'

export const wallSpecMeta: Record<WallSpec, { label: string; width: number; height: number }> = {
  'sh-db-strip': { label: '上海规范墙面信息带 (1200×250)', width: 1200, height: 250 },
  tall: { label: '长标志牌 (360×880)', width: 360, height: 880 },
  'short-white': { label: '短牌 · 白色底 (360×540)', width: 360, height: 540 },
  'short-color': { label: '短牌 · 彩色底 (360×540)', width: 360, height: 540 },
}

export interface WallSignDoc {
  version: 3
  designer: 'wall'
  id: string
  name: string
  system: TransitSystem
  spec: WallSpec
  themeColor: string
  topArrow: Direction
  darkLowerStrip?: boolean
  middleBlocks: MainSignBlock[]
  bottomBlocks: MainSignBlock[]
}

// ══════════════ 3. Station Nameplate Designer (3-Step Wizard) ══════════════
export type StationTemplateId = 'sh-platform' | 'sh-wall-name' | 'sh-psd-strip' | 'mtr-mosaic' | 'mtr-platform-strip' | 'jr-east' | 'jr-pillar' | 'jr-hanging-band' | 'bj-standard' | 'bj-roof'

export const stationTemplateMeta: Record<StationTemplateId, { name: string; system: TransitSystem; desc: string; width: number; height: number }> = {
  'sh-platform': { name: '上海地铁屏蔽门站名牌', system: 'shanghai', desc: '经典白底线路色带 + 当前站高亮与换乘色点', width: 960, height: 340 },
  'sh-wall-name': { name: '上海地铁站台大字墙牌', system: 'shanghai', desc: '深灰或白底站名、线路色带与换乘方块', width: 1100, height: 300 },
  'sh-psd-strip': { name: '上海地铁屏蔽门五站进度条', system: 'shanghai', desc: '五站进度、换乘线路与行车方向', width: 1100, height: 260 },
  'mtr-mosaic': { name: '港铁 MTR 马赛克站名牌', system: 'mtr', desc: '细密纸皮石马赛克底纹 + 港铁宋/Myriad 双语', width: 960, height: 420 },
  'mtr-platform-strip': { name: '港铁月台编号方向灯箱', system: 'mtr', desc: '深蓝底、圆形月台号与双语行车方向', width: 960, height: 250 },
  'jr-east': { name: 'JR 东日本站名标 (駅名標)', system: 'jr', desc: '振假名 + 粗框站号 + 横贯色带与双语邻站', width: 960, height: 480 },
  'jr-pillar': { name: 'JR 柱式竖版站名牌', system: 'jr', desc: '经典竖排汉字 + 平假名 + 站号方框', width: 280, height: 760 },
  'jr-hanging-band': { name: 'JR 悬挂式番线站名牌', system: 'jr', desc: '大号番线、振假名站名与双语邻站', width: 1040, height: 320 },
  'bj-standard': { name: '北京地铁站名站牌', system: 'beijing', desc: '支持普通站、终点站与双交路双色带站台', width: 960, height: 480 },
  'bj-roof': { name: '北京地铁双面屋顶地徽', system: 'beijing', desc: '车站出入口双面悬挂式屋顶站名地徽', width: 960, height: 560 },
}

export interface BranchTarget {
  stationCodeNum?: string
  stationCn: string
  stationEn: string
  lineCode: string
  lineCn: string
  lineEn: string
  lineColor: string
}

export interface StationSignDoc {
  version: 3
  designer: 'stasign'
  id: string
  name: string
  template: StationTemplateId
  stationCn: string
  stationEn: string
  twoLineEn: boolean
  ruby: string
  stationCodePrefix: string
  stationCodeNum: string
  extraTranslation: string
  threeLetterCode?: string
  stationZh?: string
  stationKo?: string
  prevCodeNum?: string
  primaryLineName: string
  primaryLineEn: string
  primaryLineCode: string
  primaryColor: string
  multiBranch: boolean
  secondaryLineName: string
  secondaryLineEn: string
  secondaryLineCode: string
  secondaryColor: string
  isTerminus: boolean
  mosaic: boolean
  direction: 'left' | 'right' | 'both'
  prevCn: string
  prevEn: string
  nextBranches: [BranchTarget, BranchTarget]
  transferColors: string[]
  transferCodes?: string[]
  stationColor?: string
  cityZoneMarks?: string[]
  secondaryCodePrefix?: string
  secondaryCodeNum?: string
  wallTone?: 'dark' | 'white'
  platformNumber?: string
  routeStartCn?: string
  routeEndCn?: string
}

const gbText = z.string().max(160)
const gbDirection = z.enum(directions)
const gbFacilityIdSet: ReadonlySet<string> = new Set(gbServiceFacilities.map(({ id }) => id))
const gbAuxiliarySchema = z.object({
  entryId: z.string().refine((id) => gbCatalogById.get(id)?.category === 'auxiliary'),
  text: gbText,
  direction: gbDirection,
})

const gbSignSchema = z.object({
  version: z.literal(3),
  designer: z.literal('gbsign'),
  id: z.string().min(1),
  name: z.string().min(1),
  entryId: z.string().refine((id) => gbCatalogById.has(id)),
  speed: z.enum(GB_SPEED_IDS),
  text: gbText,
  english: gbText,
  route: gbText,
  exit: gbText,
  value: gbText,
  direction: gbDirection,
  rows: z.array(z.object({ name: gbText, distance: gbText, direction: gbDirection })).min(2).max(5),
  lanes: z.array(z.object({ name: gbText, value: gbText, direction: gbDirection })).min(2).max(5),
  facilities: z.array(z.string().refine((id) => gbFacilityIdSet.has(id))).max(gbServiceFacilities.length)
    .refine((items) => new Set(items).size === items.length),
  symbol: z.string().refine((id) => pictogramsById.has(id)).optional(),
  palette: z.enum(['standard', 'blue', 'green', 'yellow', 'fluorescent', 'orange', 'pink']),
  frameColor: colorSchema.optional(),
  dimensions: z.boolean(),
  auxiliary: gbAuxiliarySchema.optional(),
})

export type GbSignDoc = z.infer<typeof gbSignSchema>
export type DesignerKind = 'mainsign' | 'wall' | 'stasign' | 'gbsign' | 'freeboard'
export type StudioDocument = MainSignDoc | WallSignDoc | StationSignDoc | GbSignDoc | SignDocument

export function isMainSign(doc: StudioDocument): doc is MainSignDoc {
  return doc.version === 3 && doc.designer === 'mainsign'
}
export function isWallSign(doc: StudioDocument): doc is WallSignDoc {
  return doc.version === 3 && doc.designer === 'wall'
}
export function isStationSign(doc: StudioDocument): doc is StationSignDoc {
  return doc.version === 3 && doc.designer === 'stasign'
}
export function isGbSign(doc: StudioDocument): doc is GbSignDoc {
  return doc.version === 3 && doc.designer === 'gbsign'
}
export function isFreeboard(doc: StudioDocument): doc is SignDocument {
  return doc.version === 2
}

export function uid() {
  return crypto.randomUUID()
}

export function gbSignDefaults(entry: GbCatalogEntry): Omit<GbSignDoc, 'version' | 'designer' | 'id' | 'name' | 'speed' | 'dimensions'> {
  const values = {
    speed: entry.layout === 'zone' || entry.variant === 'advisory' ? '30' : '80',
    height: '4.5', width: '3', weight: '20', axle: '10', minimum: '60', slope: '7', occupancy: '2+',
    distance: entry.variant === 'short' ? '300 m' : entry.id === 'expressway-example-gap' ? '50 m' : '1 km',
  }
  const isTourism = entry.category === 'tourism'
  return {
    entryId: entry.id,
    text: entry.text ?? (entry.layout === 'exit' ? '苏州' : entry.layout === 'notice' ? entry.name : ''),
    english: entry.english ?? (entry.layout === 'exit' && !entry.text ? 'Suzhou' : ''),
    route: entry.route ?? '',
    exit: '128',
    value: entry.value ? values[entry.value] : entry.layout === 'post' ? '128' : entry.layout === 'hectometer' ? '8' : '',
    direction: entry.direction ?? 'right',
    palette: 'standard',
    rows: [
      { name: isTourism ? '西湖景区' : '苏州', distance: '12 km', direction: 'up' },
      { name: isTourism ? '灵隐寺' : '无锡', distance: '48 km', direction: 'left' },
      { name: isTourism ? '龙井村' : '上海', distance: '85 km', direction: 'right' },
    ],
    lanes: [
      { name: '苏州', value: '120', direction: 'down' },
      { name: '上海', value: '100', direction: 'down' },
      { name: '无锡', value: '80', direction: 'down-right' },
    ],
    facilities: entry.id === 'expressway-76' || entry.id === 'road-guide-20'
      ? ['parking', 'restroom'] : ['gb-fuel', 'gb-ev-charge', 'gb-restaurant', 'restroom'],
  }
}

export function createGbSign(entryId = 'road-guide-8', name?: string, id: string = uid()): GbSignDoc {
  const entry = gbCatalogById.get(entryId) ?? gbCatalogById.get('road-guide-8')!
  return {
    version: 3, designer: 'gbsign', id, name: name ?? entry.name,
    speed: entry.category === 'expressway' ? '100-120' : '40-70', dimensions: false,
    ...gbSignDefaults(entry),
  }
}

export function block(kind: BlockKind): MainSignBlock {
  return { id: uid(), kind }
}

export function group(items: MainSignBlock[], align: GroupAlign = 'left'): MainSignGroup {
  return { id: uid(), align, items }
}

export function createMainSign(name = '新建导向标志', system: TransitSystem = 'shanghai'): MainSignDoc {
  const defaultTheme: Record<TransitSystem, SignThemeMode> = {
    shanghai: 'dark-gray',
    mtr: 'dark-blue',
    jr: 'dark-gray',
    beijing: 'dark-blue',
  }
  const topColor: Record<TransitSystem, string | undefined> = {
    shanghai: '#97d700',
    mtr: '#0071ce',
    jr: '#9acd32',
    beijing: undefined,
  }
  return {
    version: 3,
    designer: 'mainsign',
    id: uid(),
    name,
    system,
    sizePreset: '1x8',
    themeMode: defaultTheme[system],
    dualFace: false,
    activeFaceIndex: 0,
    faces: [
      { id: uid(), label: '画板 1 (正面)', topRibbonColor: topColor[system], groups: [] },
      { id: uid(), label: '画板 2 (背面)', topRibbonColor: topColor[system], groups: [] },
    ],
  }
}

export function createWallSign(name = '新建墙面标志', system: TransitSystem = 'shanghai'): WallSignDoc {
  const colorMap: Record<TransitSystem, string> = {
    shanghai: '#97d700',
    mtr: '#00204a',
    jr: '#008c3c',
    beijing: '#092f52',
  }
  return {
    version: 3,
    designer: 'wall',
    id: uid(),
    name,
    system,
    spec: system === 'shanghai' ? 'sh-db-strip' : 'tall',
    themeColor: colorMap[system],
    ...(system === 'shanghai' ? { darkLowerStrip: true } : {}),
    topArrow: 'up',
    middleBlocks: [
      block({ type: 'line-badge', system, variant: system === 'shanghai' ? 'sh-db-line' : system === 'mtr' ? 'mtr-pill' : system === 'jr' ? 'jr-code' : 'bj-classic', code: system === 'jr' ? 'JY' : '2', cn: system === 'jr' ? '山手線' : '2号线', en: system === 'jr' ? 'Yamanote Line' : 'Line 2', color: colorMap[system] }),
      block({ type: 'text', layout: '1cn-1en', cn: '人民广场', en: 'People’s Square', align: 'center' }),
    ],
    bottomBlocks: [
      block({ type: 'exit-badge', style: system === 'shanghai' ? 'sh-db-exit' : system === 'mtr' ? 'mtr-yellow' : system === 'beijing' ? 'bj-box' : 'sh-yellow', code: system === 'mtr' ? 'A1' : '1' }),
      block({ type: 'facility', symbolId: 'elevator', frame: 'square' }),
      block({ type: 'facility', symbolId: 'wheelchair', frame: 'square' }),
    ],
  }
}

export function createStationSign(name = '新建站名站牌', template: StationTemplateId = 'sh-platform'): StationSignDoc {
  if (template === 'bj-standard' || template === 'bj-roof') {
    return {
      version: 3, designer: 'stasign', id: uid(), name, template,
      stationCn: '郭公庄', stationEn: 'Guogongzhuang', twoLineEn: false, ruby: '',
      stationCodePrefix: '', stationCodeNum: '', extraTranslation: '',
      primaryLineName: '房山线', primaryLineEn: 'Fangshan Line', primaryLineCode: '房山线', primaryColor: '#e46022',
      multiBranch: true,
      secondaryLineName: '9号线', secondaryLineEn: 'Line 9', secondaryLineCode: '9', secondaryColor: '#97d700',
      isTerminus: false, mosaic: false, direction: 'right',
      prevCn: '大葆台', prevEn: 'Dabaotai',
      nextBranches: [
        { stationCn: '白盆窑', stationEn: 'Baipenyao', lineCode: '房山线', lineCn: '房山线', lineEn: 'Fangshan Line', lineColor: '#e46022' },
        { stationCn: '丰台科技园', stationEn: 'Fengtai Kejiyuan', lineCode: '9', lineCn: '9号线', lineEn: 'Line 9', lineColor: '#97d700' },
      ],
      transferColors: [],
    }
  }
  if (stationTemplateMeta[template].system === 'mtr') {
    return {
      version: 3, designer: 'stasign', id: uid(), name, template,
      stationCn: '中環', stationEn: 'Central', twoLineEn: false, ruby: '',
      stationCodePrefix: '', stationCodeNum: '', extraTranslation: '',
      stationColor: '#a2272c', platformNumber: '1',
      primaryLineName: '港島綫', primaryLineEn: 'Island Line', primaryLineCode: 'ISL', primaryColor: '#0071ce',
      multiBranch: false,
      secondaryLineName: '荃灣綫', secondaryLineEn: 'Tsuen Wan Line', secondaryLineCode: 'TWL', secondaryColor: '#e2231a',
      isTerminus: false, mosaic: true, direction: 'right',
      prevCn: '上環', prevEn: 'Sheung Wan',
      nextBranches: [
        { stationCn: '金鐘', stationEn: 'Admiralty', lineCode: 'ISL', lineCn: '港島綫', lineEn: 'Island Line', lineColor: '#0071ce' },
        { stationCn: '尖沙咀', stationEn: 'Tsim Sha Tsui', lineCode: 'TWL', lineCn: '荃灣綫', lineEn: 'Tsuen Wan Line', lineColor: '#e2231a' },
      ],
      transferColors: ['#e2231a'],
    }
  }
  if (stationTemplateMeta[template].system === 'jr') {
    return {
      version: 3, designer: 'stasign', id: uid(), name, template,
      stationCn: '東 京', stationEn: 'Tōkyō', twoLineEn: false, ruby: 'とうきょう',
      stationCodePrefix: 'JY', stationCodeNum: '01', threeLetterCode: 'TYO', stationZh: '东京', stationKo: '도쿄', prevCodeNum: '30', extraTranslation: '东京  ·  도쿄',
      cityZoneMarks: ['山', '区'], secondaryCodePrefix: 'JC', secondaryCodeNum: '01', platformNumber: '4',
      primaryLineName: '山手線', primaryLineEn: 'Yamanote Line', primaryLineCode: 'JY', primaryColor: '#9acd32',
      multiBranch: false,
      secondaryLineName: '中央線', secondaryLineEn: 'Chūō Line', secondaryLineCode: 'JC', secondaryColor: '#f15a22',
      isTerminus: false, mosaic: false, direction: 'both',
      prevCn: '有楽町', prevEn: 'Yūrakuchō',
      nextBranches: [
        { stationCn: '神田', stationEn: 'Kanda', stationCodeNum: '02', lineCode: 'JY', lineCn: '山手線', lineEn: 'Yamanote Line', lineColor: '#9acd32' },
        { stationCn: '神田', stationEn: 'Kanda', lineCode: 'JC', lineCn: '中央線', lineEn: 'Chūō Line', lineColor: '#f15a22' },
      ],
      transferColors: ['#f15a22', '#00b2e5'],
    }
  }
  return {
    version: 3, designer: 'stasign', id: uid(), name, template,
    stationCn: '人民广场', stationEn: 'People’s Square', twoLineEn: false, ruby: '',
    stationCodePrefix: '2', stationCodeNum: '', extraTranslation: '',
    primaryLineName: '2号线', primaryLineEn: 'Line 2', primaryLineCode: '2', primaryColor: '#97d700',
    multiBranch: false,
    secondaryLineName: '1号线', secondaryLineEn: 'Line 1', secondaryLineCode: '1', secondaryColor: '#e4002b',
    isTerminus: false, mosaic: false, direction: 'right',
    prevCn: '南京东路', prevEn: 'East Nanjing Road',
    nextBranches: [
      { stationCn: '南京西路', stationEn: 'West Nanjing Road', lineCode: '2', lineCn: '2号线', lineEn: 'Line 2', lineColor: '#97d700' },
      { stationCn: '新闸路', stationEn: 'Xinzha Road', lineCode: '1', lineCn: '1号线', lineEn: 'Line 1', lineColor: '#e4002b' },
    ],
    transferColors: ['#e4002b', '#0094d8'],
    transferCodes: ['1', '8'], wallTone: 'dark', routeStartCn: '陆家嘴', routeEndCn: '静安寺',
  }
}

const transitV3Schema = z.object({
  version: z.literal(3),
  designer: z.enum(['mainsign', 'wall', 'stasign']),
  id: z.string().min(1),
  name: z.string().min(1),
}).passthrough()

export const studioV3Schema = z.union([gbSignSchema, transitV3Schema])
