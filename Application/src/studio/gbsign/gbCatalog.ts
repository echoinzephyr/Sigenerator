import { GB_CATEGORIES, type GbCategory } from '../../standards/gb5768Spec'
import type { Direction } from '../../types/document'

export type GbLayout =
  | 'triangle' | 'slope' | 'warning-board' | 'crossbuck' | 'chevron' | 'stop' | 'yield' | 'prohibited'
  | 'restriction' | 'release' | 'zone' | 'mandatory' | 'lane' | 'junction' | 'stack' | 'distance'
  | 'shield' | 'street' | 'vertical' | 'boundary' | 'facility' | 'detour' | 'dead-end' | 'entrance'
  | 'exit' | 'exit-tab' | 'gantry' | 'post' | 'hectometer' | 'service' | 'toll' | 'start-end'
  | 'auxiliary' | 'notice' | 'flood-gauge' | 'text'

export type GbMark = 'empty' | 'no-entry' | 'parking' | 'long-parking' | 'passing' | 'priority' | 'paired'
export type GbValue = 'speed' | 'height' | 'width' | 'weight' | 'axle' | 'minimum' | 'slope' | 'distance' | 'occupancy'

export interface GbCatalogEntry {
  id: string
  code: string
  name: string
  category: GbCategory
  layout: GbLayout
  is2022New: boolean
  reference?: string
  alias?: string
  symbol?: string
  silhouette?: string
  direction?: Direction
  value?: GbValue
  mark?: GbMark
  text?: string
  english?: string
  route?: string
  variant?: string
}

type EntryOptions = Omit<GbCatalogEntry, 'id' | 'code' | 'category' | 'name' | 'layout' | 'is2022New'> & { is2022New?: boolean }

function catalogSection(category: GbCategory) {
  return (number: string | number, name: string, layout: GbLayout, options: EntryOptions = {}): GbCatalogEntry => {
    const { prefix } = GB_CATEGORIES.find((item) => item.id === category)!
    const code = String(number).startsWith('example-') ? '版式示例' : category === 'expressway' ? `路 ${number}` : `${prefix} ${number}`
    const alias = category === 'expressway' && typeof number === 'number' ? `高 ${number - 28}` : undefined
    return { id: `${category}-${number}`, code, name, category, layout, alias, ...options, is2022New: options.is2022New ?? false }
  }
}

const warning = catalogSection('warning')
const prohibition = catalogSection('prohibition')
const mandatory = catalogSection('mandatory')
const road = catalogSection('road-guide')
const expressway = catalogSection('expressway')
const tourism = catalogSection('tourism')
const auxiliary = catalogSection('auxiliary')
const notice = catalogSection('notice')

const triangle = (code: string | number, name: string, symbol: string, options: EntryOptions = {}) =>
  warning(code, name, 'triangle', { symbol, ...options })
const ban = (code: number, name: string, options: EntryOptions = {}) => prohibition(code, name, 'prohibited', options)
const vehicleBan = (code: number, name: string, symbol: string, is2022New = false) => ban(code, name, { symbol, is2022New })
const limit = (code: number, name: string, value: GbValue, layout: GbLayout = 'restriction') => prohibition(code, name, layout, { value })
const circle = (code: number, name: string, options: EntryOptions = {}) => mandatory(code, name, 'mandatory', options)
const directive = (code: number, name: string, direction: Direction, layout: GbLayout = 'mandatory') => mandatory(code, name, layout, { direction })
const lane = (code: number, name: string, symbol?: string, text?: string, is2022New = false) =>
  mandatory(code, name, 'lane', { symbol, text, direction: 'down', is2022New })

export const gbServiceFacilities = [
  { id: 'parking', name: '停车' }, { id: 'gb-fuel', name: '加油' }, { id: 'gb-ev-charge', name: '充电' },
  { id: 'gb-cng', name: '加气' }, { id: 'gb-hydrogen', name: '加氢' }, { id: 'gb-restaurant', name: '餐饮' },
  { id: 'gb-hotel', name: '住宿' }, { id: 'restroom', name: '卫生间' }, { id: 'gb-repair', name: '维修' },
  { id: 'gb-nursery', name: '母婴室' }, { id: 'shop', name: '商店' }, { id: 'men', name: '男卫生间' },
  { id: 'women', name: '女卫生间' }, { id: 'gb-car-wash', name: '洗车' },
] as const

export const gbCatalog: readonly GbCatalogEntry[] = [
  triangle('1-1', '交叉路口（十字）', 'gb-crossroad'),
  warning('1-2', '交叉路口（错位交叉）', 'triangle', { silhouette: 'M42 4H58V96H42Z M5 29H43V42H5Z M57 60H95V73H57Z' }),
  warning('1-3', '交叉路口（左下支路）', 'triangle', { silhouette: 'M42 4H58V96H42Z M5 69L42 43L48 53L12 80Z' }),
  warning('1-4', '交叉路口（右下支路）', 'triangle', { silhouette: 'M42 4H58V96H42Z M95 69L58 43L52 53L88 80Z' }),
  warning('1-5', '交叉路口（左上支路）', 'triangle', { silhouette: 'M42 4H58V96H42Z M5 26L12 15L48 41L42 52Z' }),
  warning('1-6', '交叉路口（右上支路）', 'triangle', { silhouette: 'M42 4H58V96H42Z M95 26L88 15L52 41L58 52Z' }),
  triangle('1-7', '交叉路口（Y形）', 'gb-y-junction'),
  triangle('1-8', '交叉路口（丁字）', 'gb-t-junction'),
  warning('1-9', '交叉路口（左侧支路）', 'triangle', { silhouette: 'M42 4H58V96H42Z M5 43H42V56H5Z' }),
  warning('1-10', '交叉路口（右侧支路）', 'triangle', { silhouette: 'M42 4H58V96H42Z M58 43H95V56H58Z' }),
  triangle('1-11', '交叉路口（环形）', 'gb-roundabout-warn'),
  triangle('2-1', '急弯路（向左）', 'gb-sharp-left'),
  triangle('2-2', '急弯路（向右）', 'gb-sharp-right'),
  triangle('3-1', '反向弯路（向左）', 'gb-reverse-left'),
  triangle('3-2', '反向弯路（向右）', 'gb-reverse-right'),
  triangle('4-1', '连续弯路', 'gb-winding'),
  triangle('4-2', '连续弯路（反向）', 'gb-winding', { variant: 'mirror' }),
  warning('5-1', '陡坡（上坡）', 'slope', { symbol: 'gb-uphill', value: 'slope' }),
  warning('5-2', '陡坡（下坡）', 'slope', { symbol: 'gb-downhill', value: 'slope' }),
  warning(6, '连续下坡', 'slope', { symbol: 'gb-downhill', value: 'slope' }),
  triangle('7-1', '窄路（两侧变窄）', 'gb-narrow-road'),
  triangle('7-2', '窄路（右侧变窄）', 'gb-narrow-right'),
  triangle('7-3', '窄路（左侧变窄）', 'gb-narrow-left'),
  triangle(8, '窄桥', 'gb-narrow-bridge'),
  triangle(9, '双向交通', 'gb-two-way'),
  triangle(10, '注意行人', 'crosswalk'),
  triangle(11, '注意儿童', 'gb-children'),
  triangle(12, '注意残疾人', 'wheelchair'),
  triangle(13, '注意非机动车', 'bicycle'),
  triangle(14, '注意电动自行车', 'gb-e-bike', { is2022New: true }),
  triangle(15, '注意牲畜', 'gb-livestock'),
  triangle(16, '注意野生动物', 'gb-animals'),
  triangle(17, '注意信号灯', 'gb-traffic-light', { variant: 'traffic-light' }),
  triangle(18, '注意落石', 'gb-falling-rocks'),
  triangle('18b', '注意落石（另一侧）', 'gb-falling-rocks', { variant: 'mirror' }),
  triangle(19, '注意横风', 'gb-crosswind'),
  triangle(20, '易滑', 'gb-slippery'),
  triangle(21, '傍山险路', 'gb-cliff-road'),
  triangle(22, '堤坝路', 'gb-embankment'),
  triangle(23, '村庄', 'gb-village'),
  triangle(24, '隧道', 'gb-tunnel'),
  triangle(25, '驼峰桥', 'gb-hump-bridge'),
  triangle(26, '路面不平', 'gb-bump'),
  triangle(27, '减速丘', 'gb-speed-hump'),
  triangle(28, '过水路面或漫水桥', 'gb-ford'),
  triangle(29, '有人看守铁路道口', 'gb-railway', { variant: 'rail-gate' }),
  triangle(30, '无人看守铁路道口', 'rail'),
  warning(31, '铁路道口叉形符号', 'crossbuck'),
  warning(32, '铁路道口斜杠符号', 'warning-board', { variant: 'rail-stripes', value: 'distance' }),
  warning(33, '事故易发路段', 'triangle', { text: '事故易发路段' }),
  triangle(34, '注意障碍物', 'gb-chevron'),
  warning(35, '注意危险', 'triangle', { text: '!' }),
  triangle(36, '施工', 'gb-roadwork', { variant: 'orange' }),
  triangle(37, '交通事故管理', 'gb-crash', { variant: 'pink', is2022New: true }),
  warning(38, '建议速度', 'warning-board', { value: 'speed', variant: 'advisory' }),
  triangle(39, '注意潮汐车道', 'gb-reversible-lane'),
  triangle(40, '注意保持车距', 'gb-no-overtake'),
  triangle(41, '注意合流（右侧）', 'gb-merge-right'),
  triangle('41b', '注意合流（左侧）', 'gb-merge-left'),
  triangle(42, '注意车道数变少', 'gb-narrow-right'),
  warning(43, '避险车道', 'warning-board', { symbol: 'gb-runaway', text: '避险车道', value: 'distance', direction: 'right' }),
  warning('44-1', '注意路面结冰', 'triangle', { variant: 'ice', reference: '图 197a' }),
  warning('44-2', '注意雨雪天', 'triangle', { variant: 'rain', reference: '图 197b' }),
  warning('44-3', '注意雾天', 'triangle', { text: '雾', variant: 'fog', reference: '图 197c' }),
  warning('44-4', '注意不利气象条件', 'triangle', { variant: 'weather', reference: '图 197d' }),
  warning(45, '注意前方车辆排队', 'warning-board', { symbol: 'gb-queue', text: '注意前方车辆排队', variant: 'black' }),
  warning(46, '线形诱导标', 'chevron', { direction: 'right' }),
  warning(47, '注意积水', 'flood-gauge', { text: '米', is2022New: true, reference: '图 201' }),

  prohibition(1, '停车让行', 'stop', { text: '停' }),
  prohibition(2, '减速让行', 'yield', { text: '让' }),
  ban(3, '会车让行', { mark: 'priority' }),
  ban(4, '禁止通行', { mark: 'empty' }),
  ban(5, '禁止驶入', { mark: 'no-entry' }),
  vehicleBan(6, '禁止机动车驶入', 'gb-hov'),
  vehicleBan(7, '禁止大型载客汽车驶入', 'bus'),
  vehicleBan(8, '禁止小型载客汽车驶入', 'gb-car-side'),
  vehicleBan(9, '禁止载货汽车驶入', 'gb-truck-side'),
  vehicleBan(10, '禁止挂车、半挂车驶入', 'gb-trailer'),
  vehicleBan(11, '禁止拖拉机驶入', 'gb-tractor'),
  vehicleBan(12, '禁止三轮汽车、低速货车驶入', 'gb-tricycle'),
  vehicleBan(13, '禁止摩托车驶入', 'gb-motorcycle'),
  vehicleBan(14, '禁止非机动车进入', 'bicycle'),
  vehicleBan(15, '禁止电动自行车进入', 'gb-e-bike', true),
  vehicleBan(16, '禁止畜力车进入', 'gb-cart'),
  vehicleBan(17, '禁止三轮车驶入', 'gb-tricycle'),
  vehicleBan(18, '禁止人力客运三轮车进入', 'gb-handcart'),
  vehicleBan(19, '禁止人力货运三轮车进入', 'gb-tricycle'),
  vehicleBan(20, '禁止人力车进入', 'gb-handcart'),
  vehicleBan(21, '禁止行人进入', 'gb-walking'),
  ban(22, '禁止某两种车辆驶入', { mark: 'paired', symbol: 'gb-truck-side' }),
  ban(23, '禁止向左转弯', { direction: 'turn-left' }),
  ban(24, '禁止向右转弯', { direction: 'turn-right' }),
  ban(25, '禁止直行', { direction: 'up' }),
  ban(26, '禁止向左和向右转弯', { direction: 'left-right' }),
  ban(27, '禁止直行和向左转弯', { direction: 'turn-left', variant: 'straight' }),
  ban(28, '禁止直行和向右转弯', { direction: 'turn-right', variant: 'straight' }),
  ban(29, '禁止掉头', { direction: 'u-turn' }),
  ban(30, '禁止超车', { mark: 'passing' }),
  prohibition(31, '解除禁止超车', 'release', { mark: 'passing' }),
  ban(32, '禁止车辆停放', { mark: 'parking' }),
  ban(33, '禁止车辆长时停放', { mark: 'long-parking' }),
  ban(34, '禁止鸣喇叭', { symbol: 'gb-horn' }),
  limit(35, '限制宽度', 'width'),
  limit(36, '限制高度', 'height'),
  limit(37, '限制质量', 'weight'),
  limit(38, '限制轴重', 'axle'),
  limit(39, '限制速度', 'speed'),
  limit(40, '解除限制速度', 'speed', 'release'),
  prohibition(41, '停车检查', 'restriction', { text: '检查', english: 'CHECK' }),
  vehicleBan(42, '禁止危险物品运输车辆驶入', 'gb-dangerous-truck'),
  prohibition(43, '区域限制速度', 'zone', { value: 'speed', text: '区域' }),
  prohibition(44, '解除区域限制速度', 'zone', { value: 'speed', text: '区域', variant: 'release' }),
  prohibition(45, '区域禁止车辆长时停放', 'zone', { mark: 'long-parking', text: '区域' }),
  prohibition(46, '解除区域禁止车辆长时停放', 'zone', { mark: 'long-parking', text: '区域', variant: 'release' }),
  prohibition(47, '区域禁止车辆停放', 'zone', { mark: 'parking', text: '区域' }),
  prohibition(48, '解除区域禁止车辆停放', 'zone', { mark: 'parking', text: '区域', variant: 'release' }),

  directive(1, '直行', 'up'),
  directive(2, '向左转弯', 'turn-left'),
  directive(3, '向右转弯', 'turn-right'),
  circle(4, '直行和向左转弯', { direction: 'turn-left', variant: 'straight' }),
  circle(5, '直行和向右转弯', { direction: 'turn-right', variant: 'straight' }),
  directive(6, '向左和向右转弯', 'left-right'),
  directive(7, '分隔带右侧行驶', 'down-right'),
  directive(8, '分隔带左侧行驶', 'down-left'),
  directive(9, '环岛行驶', 'roundabout'),
  directive(10, '单行路（向左或向右）', 'right', 'lane'),
  directive(11, '单行路（直行）', 'up', 'lane'),
  circle(12, '鸣喇叭', { symbol: 'gb-horn' }),
  circle(13, '开车灯', { symbol: 'gb-headlights', is2022New: true }),
  circle(14, '最低限速', { value: 'minimum' }),
  mandatory(15, '会车先行', 'facility', { mark: 'priority' }),
  mandatory(16, '人行横道', 'facility', { symbol: 'crosswalk', variant: 'crosswalk' }),
  directive(17, '直行车道', 'up', 'lane'),
  directive(18, '左转车道', 'turn-left', 'lane'),
  directive(19, '右转车道', 'turn-right', 'lane'),
  mandatory(20, '直行和左转合用车道', 'lane', { direction: 'turn-left', variant: 'straight' }),
  mandatory(21, '直行和右转合用车道', 'lane', { direction: 'turn-right', variant: 'straight' }),
  directive(22, '掉头车道', 'u-turn', 'lane'),
  mandatory(23, '掉头和左转合用车道', 'lane', { direction: 'u-turn', variant: 'left-turn' }),
  circle(24, '机动车行驶', { symbol: 'gb-hov' }),
  lane(25, '机动车车道', 'gb-hov', '机动车'),
  lane(26, '小型客车车道', 'gb-car-side', '小型客车', true),
  lane(27, '公交专用车道', 'bus', '公交专用'),
  lane(28, '快速公交系统专用车道', 'brt', 'BRT'),
  lane(29, '有轨电车专用车道', 'tram', '有轨电车', true),
  mandatory(30, '多乘员车辆专用车道', 'lane', { symbol: 'gb-hov', text: '多乘员车辆', value: 'occupancy', direction: 'down' }),
  circle(31, '非机动车行驶', { symbol: 'bicycle' }),
  lane(32, '非机动车车道', 'bicycle', '非机动车'),
  circle(33, '电动自行车行驶', { symbol: 'gb-e-bike', is2022New: true }),
  lane(34, '电动自行车车道', 'gb-e-bike', '电动自行车', true),
  circle(35, '行人', { symbol: 'gb-walking' }),
  circle(36, '非机动车与行人通行（分道）', { symbol: 'bicycle', mark: 'paired', variant: 'vertical-divider', is2022New: true }),
  circle(37, '非机动车与行人通行（共用）', { symbol: 'bicycle', mark: 'paired', is2022New: true }),
  circle(38, '非机动车推行', { symbol: 'bicycle', mark: 'paired', is2022New: true }),
  mandatory(39, '靠右侧车道行驶', 'lane', { symbol: 'gb-truck-side', direction: 'down-right', is2022New: true }),
  mandatory(40, '停车位', 'facility', { symbol: 'parking' }),
  directive(41, '允许掉头', 'u-turn', 'lane'),
  lane(42, '硬路肩允许行驶', 'gb-car-side', '硬路肩允许行驶', true),
  mandatory(43, '货车通行', 'restriction', { symbol: 'gb-truck-side', variant: 'green', is2022New: true }),

  road(1, '交叉路口预告（图形式）', 'junction', { symbol: 'gb-crossroad' }),
  road('1a', '丁字路口预告', 'junction', { symbol: 'gb-t-junction' }),
  road('1b', 'Y形路口预告', 'junction', { symbol: 'gb-y-junction' }),
  road(2, '环岛预告（图形式）', 'junction', { symbol: 'gb-roundabout-warn' }),
  road(3, '交叉路口预告（堆叠式）', 'stack'),
  road(4, '交叉路口预告（车道式）', 'gantry'),
  road(5, '道路编号（国道）', 'shield', { route: 'G105' }),
  road('5b', '道路编号（省道）', 'shield', { route: 'S203' }),
  road('5c', '道路编号（县道）', 'shield', { route: 'X008' }),
  road('5d', '道路编号（乡道）', 'shield', { route: 'Y002' }),
  road(6, '路名', 'street', { text: '人民路', english: 'Renmin Rd.' }),
  road('6b', '路名（带门牌号）', 'street', { text: '人民路', english: 'Renmin Rd.', variant: 'house-numbers' }),
  road('6c', '路名（双行）', 'text', { text: '人民路\nRENMIN ROAD' }),
  road('6d', '路名（竖版）', 'vertical', { text: '人民路' }),
  road(7, '道路名称方向', 'street', { text: '人民路', direction: 'up' }),
  road(8, '地点距离', 'distance'),
  road('8b', '地点距离（带道路编号）', 'distance', { route: 'G105' }),
  road(9, '地名', 'text', { text: '望城区', english: 'Wangcheng' }),
  road(10, '行政区划分界', 'boundary', { text: '河北省\n北京市' }),
  road(11, '道路管理分界', 'boundary', { text: '苏州市\n无锡市' }),
  road(12, '地点识别', 'facility', { symbol: 'gb-fuel', variant: 'identification' }),
  road('12e', '电动汽车充电站识别', 'facility', { symbol: 'gb-ev-charge', variant: 'identification', is2022New: true }),
  road(13, '停车场（区）', 'facility', { symbol: 'parking' }),
  road('13b', '室内停车场', 'facility', { symbol: 'gb-indoor-parking' }),
  road(14, '错车道', 'facility', { symbol: 'gb-emergency-bay' }),
  road(15, '港湾式紧急停车带', 'facility', { symbol: 'gb-emergency-bay', variant: 'identification' }),
  road(16, '人行天桥', 'facility', { symbol: 'footbridge' }),
  road(17, '人行地下通道', 'facility', { symbol: 'underpass' }),
  road(18, '无障碍设施', 'facility', { symbol: 'wheelchair' }),
  road(19, '服务站', 'service', { text: '服务站', english: 'SERVICE AREA', direction: 'up-right' }),
  road(20, '停车点', 'service', { text: '停车点', english: 'REST AREA', direction: 'up-right' }),
  road(21, '观景台', 'facility', { text: '观景台', symbol: 'viewpoint' }),
  road(22, '应急避难设施（场所）', 'facility', { symbol: 'emergency-exit' }),
  road(23, '超限检测站', 'facility', { text: '超限检测站', symbol: 'gb-weighing', value: 'distance', direction: 'up-right' }),
  road(24, '绕行', 'detour', { direction: 'right' }),
  road(25, '此路不通', 'dead-end'),
  road(26, '隧道出口距离', 'facility', { text: '隧道出口', symbol: 'gb-tunnel', value: 'distance', direction: 'up' }),
  road(27, '方向标志', 'text', { text: '东', english: 'EAST' }),
  road(28, '里程牌', 'post', { route: 'G105' }),
  road('28b', '百米桩', 'hectometer', { route: 'G105', reference: '图 245' }),
  road('example-altitude', '地点与海拔', 'text', { text: '海拔 2800 m', reference: '设计示例' }),
  road('example-detour', '施工绕行指路', 'detour', { direction: 'right', variant: 'orange', reference: '设计示例' }),

  expressway(29, '入口预告（两个方向）', 'entrance', { route: 'G2', direction: 'up-right', variant: 'two' }),
  expressway(30, '入口预告（一个方向）', 'entrance', { route: 'G2', direction: 'up-right' }),
  expressway(31, '无编号高速公路或城市快速路入口预告', 'entrance', { direction: 'up-right' }),
  expressway(32, '共线高速公路入口预告', 'entrance', { route: 'G2 / G42', direction: 'up-right' }),
  expressway(33, '地点、方向', 'text', { text: '合肥', direction: 'up-right' }),
  expressway(34, '带编号信息的地点、方向', 'text', { route: 'G3', text: '天津', direction: 'up-right' }),
  expressway(35, '带编号、方向信息的地点、方向', 'text', { route: 'G3', text: '天津', direction: 'up-right' }),
  expressway(36, '高速公路命名编号', 'shield', { route: 'G2', text: '京沪高速' }),
  expressway('36b', '省级高速公路命名编号', 'shield', { route: 'S20', text: '外环高速' }),
  expressway(37, '高速公路或快速路路名', 'street', { text: '环城高速' }),
  expressway(38, '高速地点距离', 'distance'),
  expressway(39, '城市区域多个出口时地点距离', 'distance'),
  expressway(40, '前方到达道路上的地点距离', 'distance', { route: 'G42' }),
  expressway(41, '出口编号', 'exit-tab'),
  expressway(42, '一般互通出口预告（有道路编号）', 'exit', { route: 'S203', value: 'distance', direction: 'up-right' }),
  expressway(43, '一般互通出口方向（有道路编号）', 'exit', { route: 'S203', direction: 'up-right' }),
  expressway(44, '一般互通出口预告（无道路编号）', 'exit', { value: 'distance', direction: 'up-right' }),
  expressway(45, '一般互通出口方向（无道路编号）', 'exit', { direction: 'up-right' }),
  expressway(46, '枢纽互通立交出口预告', 'exit', { route: 'G42', value: 'distance', direction: 'up-right' }),
  expressway(47, '枢纽互通立交出口方向', 'exit', { route: 'G42', direction: 'up-right' }),
  expressway(48, '直出车道出口方向', 'exit', { direction: 'down', variant: 'exit-only' }),
  expressway(49, '道路分岔预告', 'gantry', { reference: '图 271a' }),
  expressway(50, '枢纽互通双出口预告', 'stack', { value: 'distance', reference: '图 271b / 图 272' }),
  expressway(51, '双车道出口方向', 'gantry', { reference: '图 271c / 图 273' }),
  expressway(52, '短距离出口预告（300、200、100 m）', 'exit', { value: 'distance', direction: 'up-right', variant: 'short' }),
  expressway(53, '出口', 'exit', { text: '出口', english: 'EXIT', direction: 'up-right' }),
  expressway(54, '下一出口预告', 'exit', { text: '下一出口', english: 'NEXT EXIT', value: 'distance', direction: 'up-right' }),
  expressway(55, '高速公路起点', 'start-end', { route: 'G2', text: '起点', english: 'BEGIN' }),
  expressway(56, '无编号高速公路或快速路起点', 'start-end', { text: '起点', english: 'BEGIN' }),
  expressway(57, '高速公路终点预告', 'start-end', { route: 'G2', text: '终点', value: 'distance', variant: 'end' }),
  expressway(58, '无编号高速公路或快速路终点预告', 'start-end', { text: '终点', value: 'distance', variant: 'end' }),
  expressway(59, '高速公路终点', 'start-end', { route: 'G2', text: '终点', english: 'END', variant: 'end' }),
  expressway(60, '无编号高速公路或快速路终点', 'start-end', { text: '终点', english: 'END', variant: 'end' }),
  expressway(61, '道路交通信息', 'text', { text: '道路交通信息', english: 'TRAFFIC INFORMATION' }),
  expressway(62, '高速里程牌', 'post', { route: 'G2', variant: 'column' }),
  expressway(63, '无编号高速公路或快速路里程牌', 'post', { variant: 'column', text: '永宜高速' }),
  expressway(64, '高速百米牌', 'hectometer'),
  expressway(65, '停车领卡', 'toll', { text: '停车领卡', symbol: 'tickets' }),
  expressway(66, '特殊天气建议速度', 'warning-board', { text: '雨雾天气建议速度', value: 'speed', variant: 'black' }),
  expressway(67, '紧急电话指引', 'facility', { symbol: 'emergency-phone', value: 'distance', direction: 'right' }),
  expressway(68, '电话位置指示', 'facility', { symbol: 'emergency-phone' }),
  expressway(69, '救援电话', 'text', { text: '救援电话', english: '12122', symbol: 'emergency-phone' }),
  expressway(70, '收费站预告及收费站', 'toll', { text: '收费站', english: 'TOLL STATION', symbol: 'gb-toll-canopy', value: 'distance' }),
  expressway(71, 'ETC 车道指引', 'toll', { text: 'ETC 车道', direction: 'up' }),
  expressway(72, '电子不停车收费车道', 'toll', { text: 'ETC', direction: 'down', is2022New: true }),
  expressway(73, '人工收费车道', 'toll', { text: '人工收费', direction: 'down', is2022New: true }),
  expressway(74, '绿色通道', 'toll', { text: '绿色通道', direction: 'down' }),
  expressway(75, '服务区预告', 'service', { text: '阳澄湖服务区', english: 'SERVICE AREA', direction: 'up-right', value: 'distance' }),
  expressway(76, '停车区预告', 'service', { text: '停车区', english: 'REST AREA', direction: 'up-right', value: 'distance' }),
  expressway(77, '爬坡车道', 'facility', { text: '爬坡车道', symbol: 'gb-merge-right', value: 'distance' }),
  expressway('example-gantry', '分车道龙门架', 'gantry', { reference: '图 273' }),
  expressway('example-gap', '车距确认', 'text', { text: '车距确认', value: 'distance', reference: '2009 版示例' }),
  expressway('example-tunnel', '隧道名称与长度', 'facility', { text: '长青隧道', english: 'TUNNEL', symbol: 'gb-tunnel', value: 'distance', reference: '设计示例' }),

  tourism(1, '旅游区距离', 'distance', { symbol: 'gb-scenic' }),
  tourism(2, '旅游区方向', 'text', { text: '西湖景区', english: 'West Lake', direction: 'right', symbol: 'gb-scenic', value: 'distance' }),
  tourism(3, '信息服务', 'facility', { symbol: 'information' }),
  tourism(4, '徒步', 'facility', { symbol: 'gb-hiking' }),
  tourism(5, '索道', 'facility', { symbol: 'gb-cable-car' }),
  tourism(6, '野营地', 'facility', { symbol: 'gb-camping' }),
  tourism(7, '营火', 'facility', { symbol: 'gb-campfire' }),
  tourism(8, '旅居车营地', 'facility', { symbol: 'gb-trailer' }),
  tourism(9, '骑马', 'facility', { symbol: 'gb-horse-riding' }),
  tourism(10, '钓鱼', 'facility', { symbol: 'gb-fishing' }),
  tourism(11, '高尔夫球', 'facility', { symbol: 'gb-golf' }),
  tourism(12, '潜水', 'facility', { symbol: 'gb-swimming', variant: 'diving' }),
  tourism(13, '游泳', 'facility', { symbol: 'gb-swimming' }),
  tourism(14, '划船', 'facility', { symbol: 'gb-boating' }),
  tourism(15, '冬季游览区', 'facility', { symbol: 'gb-skiing', variant: 'winter' }),
  tourism(16, '滑雪', 'facility', { symbol: 'gb-skiing' }),
  tourism(17, '滑冰', 'facility', { symbol: 'gb-skiing', variant: 'skating' }),
  tourism('example-start', '旅游区起点', 'text', { text: '西湖景区', english: 'West Lake', symbol: 'gb-scenic', reference: '图 319' }),

  auxiliary(1, '时间范围', 'auxiliary', { text: '7:00–9:00\n17:00–19:00' }),
  auxiliary(2, '公交车除外', 'auxiliary', { text: '公交车除外' }),
  auxiliary(3, '机动车', 'auxiliary', { symbol: 'gb-hov' }),
  auxiliary(4, '货车', 'auxiliary', { symbol: 'gb-truck-side' }),
  auxiliary(5, '货车、拖拉机', 'auxiliary', { symbol: 'gb-truck-side', variant: 'tractor' }),
  auxiliary(6, '行驶方向', 'auxiliary', { direction: 'right' }),
  auxiliary(7, '向前距离', 'auxiliary', { text: '200 m', direction: 'up' }),
  auxiliary(8, '向左距离', 'auxiliary', { text: '100 m', direction: 'left' }),
  auxiliary(9, '向左、向右', 'auxiliary', { direction: 'left-right' }),
  auxiliary(10, '向右距离', 'auxiliary', { text: '100 m', direction: 'right' }),
  auxiliary(11, '区域范围', 'auxiliary', { text: '二环路区域内' }),
  auxiliary(12, '距离某地', 'auxiliary', { text: '200 m' }),
  auxiliary(13, '长度', 'auxiliary', { text: '长度 300 m' }),
  auxiliary(14, '学校', 'auxiliary', { text: '学校', variant: 'school' }),
  auxiliary(15, '海关', 'auxiliary', { text: '海关' }),
  auxiliary(16, '事故', 'auxiliary', { text: '事故' }),
  auxiliary(17, '塌方', 'auxiliary', { text: '塌方' }),
  auxiliary(18, '教练车行驶路线', 'auxiliary', { text: '教练路线' }),
  auxiliary(19, '驾驶考试路线', 'auxiliary', { text: '考试路线' }),
  auxiliary(20, '组合辅助标志', 'auxiliary', { text: '100 m\n7:30–18:30', direction: 'right' }),

  // Chapter 11 labels its examples by figure. 告 codes are catalog aliases.
  notice(1, '严禁酒后驾车', 'notice', { symbol: 'gb-no-alcohol', reference: '11.4 设计示例' }),
  notice(2, '系安全带', 'notice', { symbol: 'gb-seatbelt', variant: 'seatbelt', reference: '图 324c' }),
  notice(3, '驾驶时禁用手持电话', 'notice', { text: '驾驶时\n禁用手持电话', variant: 'no-phone', reference: '图 324a' }),
  notice(4, '禁扔弃物', 'notice', { variant: 'no-litter', reference: '图 324b' }),
  notice(5, '交替通行', 'notice', { variant: 'vertical', reference: '图 324d' }),
  notice(6, '严禁空挡下坡', 'notice', { reference: '图 324e' }),
  notice(7, '前方车道控制', 'notice', { variant: 'lane-control', reference: '图 324f', is2022New: true }),
  notice(8, '高速公路编号信息', 'notice', { text: '京沪高速', route: 'G2', reference: '图 320', is2022New: true }),
  notice(9, '交通监控设备信息', 'notice', { text: '违法抓拍', symbol: 'cctv', reference: '图 321', is2022New: true }),
  notice(10, '区间测速', 'notice', { text: '区间测速\n长度 500 m', reference: '图 322', is2022New: true }),
  notice(11, '路外设施指引', 'notice', { text: '车辆管理所\n税务服务厅', direction: 'right', reference: '图 323' }),
  notice(12, '严禁超载', 'notice', { symbol: 'gb-truck-side', reference: '11.4 设计示例' }),
  notice(13, '保持车距', 'notice', { symbol: 'gb-no-overtake', reference: '11.4 设计示例' }),
  notice(14, '礼让行人', 'notice', { symbol: 'crosswalk', reference: '11.4 设计示例' }),
  notice(15, '前方学校减速慢行', 'notice', { text: '前方学校\n减速慢行', symbol: 'gb-children', reference: '11.4 设计示例' }),
  notice(16, '禁止占用应急车道', 'notice', { text: '禁止占用\n应急车道', reference: '11.4 设计示例' }),
  notice(17, '严禁疲劳驾驶', 'notice', { reference: '11.4 设计示例' }),
]

export const gbCatalogById = new Map(gbCatalog.map((entry) => [entry.id, entry]))

export function findGbSigns(query: string, category?: GbCategory, newOnly = false) {
  const normalize = (text: string) => text.normalize('NFKC').toLowerCase().replace(/[\s-]+/g, '').replace(/^指(?=\d)/, '示')
  const key = normalize(query).replace(/2022(?:新增|new)?/g, '')
  const onlyNew = newOnly || /2022/.test(query.normalize('NFKC'))
  return gbCatalog.filter((entry) => (
    (!category || entry.category === category) && (!onlyNew || entry.is2022New) &&
    (!key || [entry.code, entry.alias, entry.name, entry.text, entry.english, entry.reference, entry.id, entry.layout, entry.value]
      .some((value) => value && normalize(value).includes(key)))
  ))
}
