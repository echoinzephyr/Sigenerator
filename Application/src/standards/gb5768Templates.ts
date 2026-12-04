import { gbCatalog, gbCatalogById, gbServiceFacilities, type GbCatalogEntry } from '../studio/gbsign/gbCatalog'
import { buildGbSignScene } from '../studio/gbsign/gbLayout'
import { createGbSign } from '../studio/types/studio'
import { directions, type SceneNode } from '../types/document'
import type { GbCategory } from './gb5768Spec'
import { C, arrow, badge, board, choice, direction, field, icon, names, shape, text, type Template } from './helpers'

const prohibitionChoices = catalogChoices('prohibition')
const warningChoices = catalogChoices('warning')
const mandatoryChoices = catalogChoices('mandatory')

function routeShield(id: string, route: string, x: number, y: number, w: number, h: number) {
  const clean = route.trim().toUpperCase()
  if (/^G\d{3,}$/.test(clean)) return badge(id, 'gb-national', clean, x, y, w, Math.round(h * 0.62), C.natRed, C.white)
  if (/^S\d{3,}$/.test(clean)) return badge(id, 'gb-provincial', clean, x, y, w, Math.round(h * 0.62), C.warnYellow, C.black)
  if (/^[XY]\d+/.test(clean)) return badge(id, 'gb-county', clean, x, y, w, Math.round(h * 0.62), C.white, C.black)
  const provincial = clean.startsWith('S')
  return badge(id, 'gb-expressway', clean || 'G2', x, y, w, h, C.green, C.white,
    provincial ? '省级高速' : '国家高速', provincial ? C.yellow : C.red)
}

/** Freeboard templates, including the original 32 template IDs used by saved projects. */
export const gb5768Templates: Template[] = [
  // ═══════════════════ 1. 高速指路 (13) ═══════════════════
  {
    id: 'gb-expressway-exit', name: '高速出口预告牌', category: '高速指路', standard: 'gb5768',
    size: [960, 540], board: board('transparent'),
    fields: [
      ...names('苏州 · 园区', 'Suzhou · SIP'), field('route', '道路编号', 'G2'),
      field('exit', '出口编号', '23'), choice('exitSide', '出口位置', '右侧外挂', ['右侧外挂', '左侧外挂']),
      field('distance', '距离', '500 m'), direction('up-right'),
    ],
    layout: (p) => {
      const tabX = p.exitSide === '左侧外挂' ? 42 : 708
      return [
        badge('外挂出口角标', 'gb-exit', p.exit, tabX, 4, 210, 74, C.green, C.white, '出口'),
        shape('主绿底双白边牌面', 0, 74, 960, 466, C.green, { kind: 'double-border', radius: 22, stroke: C.white }),
        routeShield('高速编号', p.route, 54, 154, 166, 184),
        text('出口地名', p.title, 252, 156, 480, 76, C.white, { secondary: p.english }),
        text('预告距离', p.distance, 252, 368, 420, 68, C.white, { letterSpacing: 1 }),
        arrow('出口箭头', 'gb5768', p.direction, 750, 212, 152),
      ]
    },
  },
  {
    id: 'gb-expressway-action', name: '高速出口行动点标志', category: '高速指路', standard: 'gb5768',
    size: [960, 520], board: board('transparent'),
    fields: [
      ...names('苏州新区', 'Suzhou New District'), field('sub', '第二地名', '高新区 / 浒墅关'),
      field('exit', '出口编号', '23A'), direction('up-right'),
    ],
    layout: (p) => [
      badge('外挂出口角标', 'gb-exit', p.exit, 704, 4, 214, 74, C.green, C.white, '出口'),
      shape('主绿底牌面', 0, 74, 960, 446, C.green, { kind: 'double-border', radius: 22, stroke: C.white }),
      text('主出口地名', p.title, 62, 146, 630, 82, C.white, { secondary: p.english }),
      text('辅助地名', p.sub, 62, 344, 630, 52, C.white),
      arrow('行动点箭头', 'gb5768', p.direction, 728, 198, 174),
    ],
  },
  {
    id: 'gb-expressway-next-exit', name: '高速下一出口预告牌', category: '高速指路', standard: 'gb5768',
    size: [840, 420], board: board(C.green, 'double', 22),
    fields: [field('header', '顶栏文字', '下一出口'), ...names('昆山 · 陆家', 'Kunshan · Lujia'), field('distance', '距离', '12 km')],
    layout: (p) => [
      text('顶栏提示', p.header, 60, 42, 720, 54, C.white, { align: 'center', letterSpacing: 6 }),
      shape('横分隔线', 56, 120, 728, 4, C.white),
      text('下一出口地名', p.title, 60, 152, 720, 78, C.white, { align: 'center', secondary: p.english }),
      text('距离', p.distance, 60, 314, 720, 62, C.white, { align: 'center' }),
    ],
  },
  {
    id: 'gb-expressway-naming', name: '高速公路命名与编号牌', category: '高速指路', standard: 'gb5768',
    size: [920, 320], board: board(C.green, 'double', 22),
    fields: [field('route', '高速编号', 'G2'), ...names('京沪高速', 'Beijing–Shanghai Expressway')],
    layout: (p) => [
      routeShield('高速编号', p.route, 56, 66, 168, 188),
      text('高速名称', p.title, 260, 76, 610, 92, C.white, { secondary: p.english, letterSpacing: 6 }),
    ],
  },
  {
    id: 'gb-expressway-distance', name: '高速地点距离标志 (里程牌)', category: '高速指路', standard: 'gb5768',
    size: [840, 540], board: board(C.green, 'double', 22),
    fields: [
      field('route', '高速编号', 'G2'),
      field('city1', '地点 1', '苏州'), field('km1', '里程 1', '42 km'),
      field('city2', '地点 2', '无锡'), field('km2', '里程 2', '86 km'),
      field('city3', '地点 3', '南京'), field('km3', '里程 3', '245 km'),
    ],
    layout: (p) => [
      routeShield('高速编号', p.route, 344, 34, 152, 134),
      shape('顶部分隔线', 56, 188, 728, 3, C.white),
      text('地点1', p.city1, 64, 214, 430, 64, C.white), text('里程1', p.km1, 500, 214, 276, 64, C.white, { align: 'right' }),
      text('地点2', p.city2, 64, 314, 430, 64, C.white), text('里程2', p.km2, 500, 314, 276, 64, C.white, { align: 'right' }),
      text('地点3', p.city3, 64, 414, 430, 64, C.white), text('里程3', p.km3, 500, 414, 276, 64, C.white, { align: 'right' }),
    ],
  },
  {
    id: 'gb-expressway-interchange', name: '高速枢纽互通分流牌', category: '高速指路', standard: 'gb5768',
    size: [1040, 500], board: board(C.green, 'double', 22),
    fields: [
      field('straightRoute', '直行编号', 'G2'), field('straightCity', '直行目的地', '南京 · 无锡'),
      field('branchRoute', '分岔编号', 'G1522'), field('branchCity', '分岔目的地', '杭州 · 嘉兴'),
      field('distance', '枢纽预告距离', '1 km'),
    ],
    layout: (p) => [
      routeShield('直行编号', p.straightRoute, 54, 52, 140, 146),
      text('直行地名', p.straightCity, 218, 80, 310, 62, C.white),
      arrow('直行箭头', 'gb5768', 'up', 220, 278, 128),
      shape('枢纽竖隔线', 534, 42, 6, 416, C.white),
      routeShield('分岔编号', p.branchRoute, 566, 52, 160, 146),
      text('分岔地名', p.branchCity, 744, 80, 260, 60, C.white),
      arrow('分岔箭头', 'gb5768', 'up-right', 710, 262, 134),
      text('预告距离', p.distance, 566, 396, 420, 52, C.white, { align: 'center' }),
    ],
  },
  {
    id: 'gb-expressway-service', name: '高速服务区预告牌', category: '高速指路', standard: 'gb5768',
    size: [920, 500], board: board(C.green, 'double', 22),
    fields: [
      ...names('阳澄湖服务区', 'Yangchenghu Service Area'), field('distance', '距离', '2 km'),
      { key: 'ev', label: '包含充电站图标', value: true },
    ],
    layout: (p) => [
      text('服务区名', p.title, 54, 48, 812, 74, C.white, { align: 'center', secondary: p.english }),
      text('距离', p.distance, 54, 218, 812, 68, C.white, { align: 'center' }),
      shape('设施分隔线', 66, 312, 788, 3, C.white),
      icon('gb-fuel', 96, 342, 92, C.white, '加油'),
      icon(p.ev === 'true' ? 'gb-ev-charge' : 'gb-hotel', 236, 342, 92, C.white, '充电或住宿'),
      icon('gb-restaurant', 376, 342, 92, C.white, '餐饮'),
      icon('restroom', 516, 342, 92, C.white, '卫生间'),
      icon('parking', 656, 342, 92, C.white, '停车'),
      icon('gb-repair', 762, 342, 82, C.white, '汽修'),
    ],
  },
  {
    id: 'gb-expressway-entrance', name: '高速入口预告 (蓝底套绿底)', category: '高速指路', standard: 'gb5768',
    size: [960, 480], board: board(C.blue, 'double', 22),
    fields: [
      field('route', '高速编号', 'G2'), ...names('京沪高速入口', 'G2 Expressway Entrance'),
      field('distance', '距离 / 提示', '前方 300 m 右转'), direction('right'),
    ],
    layout: (p) => [
      shape('内嵌高速绿牌', 54, 52, 676, 260, C.green, { kind: 'double-border', radius: 16, stroke: C.white }),
      routeShield('高速编号', p.route, 88, 92, 148, 174),
      text('高速入口名', p.title, 260, 106, 444, 62, C.white, { secondary: p.english }),
      text('引导说明', p.distance, 54, 348, 676, 56, C.white, { align: 'center' }),
      arrow('入口方向', 'gb5768', p.direction, 764, 166, 144),
    ],
  },
  {
    id: 'gb-gantry', name: '龙门架分车道指示牌', category: '高速指路', standard: 'gb5768',
    size: [1020, 460], board: board(C.green, 'double', 22),
    fields: [
      field('route', '道路编号', 'G2'), field('left', '左侧车道', '上海'), field('middle', '中间车道', '浦东'),
      field('right', '右侧车道', '虹桥机场'), { key: 'speeds', label: '显示分车道限速圆牌', value: true },
    ],
    layout: (p) => [
      routeShield('道路编号', p.route, 438, 30, 144, 114),
      ...[p.left, p.middle, p.right].flatMap((name, index) => [
        text('目的地 ' + index, name, 42 + index * 320, 164, 296, 54, C.white, { align: 'center' }),
        ...(p.speeds === 'true' ? [
          badge('限速 ' + index, 'gb-limit', index === 0 ? '120' : index === 1 ? '100' : '80', 142 + index * 320, 232, 94, 94, C.white, C.black, undefined, C.red),
          arrow('车道 ' + index, 'gb5768', index === 2 ? 'up-right' : 'up', 146 + index * 320, 338, 86),
        ] : [
          arrow('车道 ' + index, 'gb5768', index === 2 ? 'up-right' : 'up', 138 + index * 320, 262, 108),
        ]),
      ]),
      ...[346, 674].map((x) => shape('车道分隔 ' + x, x, 164, 5, 248, C.white, { kind: 'line', dashed: true })),
    ],
  },
  {
    id: 'gb-expressway-start-end', name: '高速公路起点 / 终点', category: '高速指路', standard: 'gb5768',
    size: [720, 480], board: board(C.green, 'double', 22),
    fields: [choice('mode', '类型', '起点', ['起点', '终点']), field('route', '高速编号', 'G2'), field('title', '高速名称', '京沪高速起点')],
    layout: (p) => [
      routeShield('高速编号', p.route, 66, 68, 164, 184),
      icon('gb-expressway-icon', 340, 56, 260, C.white, '高速跨线桥符号'),
      ...(p.mode === '终点' ? [shape('终点红斜杠', 260, 168, 410, 26, C.red, { radius: 4 })] : []),
      text('名称', p.title, 54, 344, 612, 66, C.white, { align: 'center' }),
    ].map((node) => node.id === '终点红斜杠' ? { ...node, rotation: -35 } : node),
  },
  {
    id: 'gb-toll-station', name: '收费站 / ETC 车道牌', category: '高速指路', standard: 'gb5768',
    size: [880, 420], board: board(C.green, 'double', 22),
    fields: [
      choice('mode', '牌面类型', '收费站预告', ['收费站预告', 'ETC 专用车道']),
      field('title', '名称', '花桥收费站'), field('sub', '辅助信息 / 距离', '前方 1 km · 减速慢行'),
    ],
    layout: (p) => p.mode === 'ETC 专用车道' ? [
      shape('ETC 蓝底区', 38, 38, 804, 210, C.blue, { radius: 12 }),
      text('ETC 标识', 'ETC 专用', 64, 72, 752, 92, C.white, { align: 'center', secondary: 'Electronic Toll Collection' }),
      arrow('车道箭头', 'gb5768', 'down', 382, 268, 116),
    ] : [
      text('收费站名', p.title, 64, 78, 752, 86, C.white, { align: 'center', secondary: 'Toll Station' }),
      text('距离提示', p.sub, 64, 272, 752, 58, C.yellow, { align: 'center' }),
    ],
  },
  {
    id: 'gb-expressway-tunnel', name: '隧道名称与长度预告牌', category: '高速指路', standard: 'gb5768',
    size: [880, 380], board: board(C.green, 'double', 22),
    fields: [
      choice('roadType', '道路底色', '高速绿底', ['高速绿底', '一般道路蓝底']),
      field('title', '隧道名称', '秦岭终南山隧道'), field('length', '隧道长度', '全长 18020 m'),
    ],
    layout: (p) => [
      ...(p.roadType === '一般道路蓝底' ? [shape('蓝底覆盖', 0, 0, 880, 380, C.blue, { kind: 'double-border', radius: 22, stroke: C.white })] : []),
      icon('gb-tunnel', 62, 102, 168, C.white, '隧道洞口'),
      text('隧道名', p.title, 260, 88, 566, 74, C.white),
      text('隧道全长', p.length, 260, 216, 566, 62, C.white),
    ],
  },
  {
    id: 'gb-expressway-distance-check', name: '高速车距确认标志', category: '高速指路', standard: 'gb5768',
    size: [540, 340], board: board(C.green, 'double', 20),
    fields: [
      choice('value', '标牌内容', '100 m', ['0 m', '50 m', '100 m', '200 m', '车距确认']),
      field('custom', '自定义覆盖文字 (可选)', ''),
    ],
    layout: (p) => {
      const display = p.custom.trim() || p.value
      const big = display.length <= 5
      return [
        text('车距标值', display, 40, big ? 84 : 112, 460, big ? 136 : 86, C.white, { align: 'center' }),
      ]
    },
  },

  // ═══════════════════ 2. 一般道路与路名 (10) ═══════════════════
  {
    id: 'gb-urban-crossing', name: '城市十字路口指路牌', category: '一般道路与路名', standard: 'gb5768',
    size: [960, 540], board: board(C.blue, 'double', 22),
    fields: [
      ...names('人民大道', 'Renmin Avenue'), field('left', '左转路名', '中山路'), field('leftEn', '左转英文', 'Zhongshan Rd.'),
      field('right', '右转路名', '南京路'), field('rightEn', '右转英文', 'Nanjing Rd.'),
    ],
    layout: (p) => [
      text('直行路名', p.title, 210, 42, 540, 58, C.white, { align: 'center', secondary: p.english }),
      shape('主路干线', 462, 238, 36, 260, C.white, { radius: 4 }),
      shape('横向支路', 152, 294, 656, 26, C.white, { radius: 4 }),
      arrow('直行', 'gb5768', 'up', 426, 172, 108),
      arrow('左转', 'gb5768', 'left', 68, 250, 114),
      arrow('右转', 'gb5768', 'right', 778, 250, 114),
      text('左转路名', p.left, 48, 376, 386, 52, C.white, { align: 'center', secondary: p.leftEn }),
      text('右转路名', p.right, 526, 376, 386, 52, C.white, { align: 'center', secondary: p.rightEn }),
    ],
  },
  {
    id: 'gb-urban-distance', name: '一般道路地点距离标志', category: '一般道路与路名', standard: 'gb5768',
    size: [840, 520], board: board(C.blue, 'double', 22),
    fields: [
      field('route', '国/省道编号', 'G104'),
      field('city1', '地点 1', '昆山'), field('km1', '里程 1', '18 km'),
      field('city2', '地点 2', '苏州'), field('km2', '里程 2', '54 km'),
      field('city3', '地点 3', '常州'), field('km3', '里程 3', '128 km'),
    ],
    layout: (p) => [
      routeShield('国省道编号', p.route, 326, 40, 188, 152),
      shape('顶部分隔线', 56, 168, 728, 3, C.white),
      text('地点1', p.city1, 64, 198, 430, 62, C.white), text('里程1', p.km1, 500, 198, 276, 62, C.white, { align: 'right' }),
      text('地点2', p.city2, 64, 296, 430, 62, C.white), text('里程2', p.km2, 500, 296, 276, 62, C.white, { align: 'right' }),
      text('地点3', p.city3, 64, 394, 430, 62, C.white), text('里程3', p.km3, 500, 394, 276, 62, C.white, { align: 'right' }),
    ],
  },
  {
    id: 'gb-distance-with-route', name: '嵌套编号多行里程牌 (路16)', category: '一般道路与路名', standard: 'gb5768',
    size: [860, 500], board: board(C.blue, 'double', 20),
    fields: [
      field('row1', '第 1 行地名', '南直路'), field('km1', '第 1 行距离', '2 km'),
      field('row2', '第 2 行地名', '八一路'), field('km2', '第 2 行距离', '15 km'),
      field('route3', '第 3 行嵌套编号', 'G101'), field('km3', '第 3 行距离', '25 km'),
    ],
    layout: (p) => [
      text('行1地名', p.row1, 64, 58, 440, 74, C.white), text('行1距离', p.km1, 510, 58, 286, 74, C.white, { align: 'right' }),
      shape('分隔1', 42, 168, 776, 5, C.white),
      text('行2地名', p.row2, 64, 206, 440, 74, C.white), text('行2距离', p.km2, 510, 206, 286, 74, C.white, { align: 'right' }),
      shape('分隔2', 42, 316, 776, 5, C.white),
      routeShield('行3编号', p.route3, 64, 344, 180, 178),
      text('行3距离', p.km3, 510, 356, 286, 74, C.white, { align: 'right' }),
    ],
  },
  {
    id: 'gb-street-name', name: '标准城市街道名牌', category: '一般道路与路名', standard: 'gb5768',
    size: [960, 300], board: board(C.blue, 'single', 12),
    fields: [
      ...names('南京东路', 'NANJING DONG LU'),
      choice('axis', '走向方位', '东西走向', ['东西走向', '南北走向']),
      choice('style', '配色风格', '经典蓝底', ['经典蓝底', '上白下蓝']),
    ],
    layout: (p) => {
      const leftDir = p.axis === '东西走向' ? '西' : '南'
      const rightDir = p.axis === '东西走向' ? '东' : '北'
      const split = p.style === '上白下蓝'
      return [
        ...(split ? [shape('上白底区', 10, 10, 940, 196, C.white, { radius: 8 })] : []),
        text('左方位', leftDir, 44, 52, 80, 56, split ? C.blue : C.white, { align: 'center' }),
        text('右方位', rightDir, 836, 52, 80, 56, split ? C.blue : C.white, { align: 'center' }),
        text('道路中文名', p.title, 140, 42, 680, 114, split ? C.black : C.white, { align: 'center', letterSpacing: 14 }),
        text('道路拼音', p.english, 120, 214, 720, 44, C.white, { align: 'center', letterSpacing: 4 }),
      ]
    },
  },
  {
    id: 'gb-street-house-num', name: '双向带门牌号路名牌 (路15)', category: '一般道路与路名', standard: 'gb5768',
    size: [1040, 260], board: board(C.blue, 'double', 16),
    fields: [
      field('title', '道路名称', '西土城路'),
      choice('axis', '走向', '南北走向', ['南北走向', '东西走向']),
      field('leftNum', '左侧门牌区间', '121–240'), field('rightNum', '右侧门牌区间', '1–120'),
    ],
    layout: (p) => {
      const leftDir = p.axis === '南北走向' ? '南' : '西'
      const rightDir = p.axis === '南北走向' ? '北' : '东'
      return [
        text('左门牌', p.leftNum, 42, 46, 170, 30, C.white, { align: 'center' }),
        text('左方位', leftDir, 42, 102, 74, 56, C.white, { align: 'center' }),
        arrow('左箭头', 'gb5768', 'left', 120, 100, 68, C.white),
        text('主路名', p.title, 210, 58, 620, 126, C.white, { align: 'center', letterSpacing: 14 }),
        arrow('右箭头', 'gb5768', 'right', 852, 100, 68, C.white),
        text('右方位', rightDir, 924, 102, 74, 56, C.white, { align: 'center' }),
        text('右门牌', p.rightNum, 828, 46, 170, 30, C.white, { align: 'center' }),
      ]
    },
  },
  {
    id: 'gb-street-multiline', name: '双行方版路名牌 (路14a)', category: '一般道路与路名', standard: 'gb5768',
    size: [600, 440], board: board(C.blue, 'double', 20),
    fields: [field('line1', '第一行', '新街口'), field('line2', '第二行', '外大街')],
    layout: (p) => [
      text('第一行', p.line1, 48, 58, 504, 140, C.white, { align: 'center', letterSpacing: 10 }),
      text('第二行', p.line2, 48, 224, 504, 140, C.white, { align: 'center', letterSpacing: 10 }),
    ],
  },
  {
    id: 'gb-street-vertical', name: '竖版立柱路名牌 (路14d)', category: '一般道路与路名', standard: 'gb5768',
    size: [260, 740], board: board(C.blue, 'double', 20),
    fields: [field('title', '竖排路名', '师大北路')],
    layout: (p) => [
      text('竖排路名', p.title, 36, 44, 188, 128, C.white, { vertical: true }, 652),
    ],
  },
  {
    id: 'gb-place-name', name: '地名 / 行政区界牌 (路17/19)', category: '一般道路与路名', standard: 'gb5768',
    size: [720, 300], board: board(C.blue, 'double', 20),
    fields: [
      field('title', '地名 / 界牌文字', '北京界'),
      field('english', '英文 / 拼音 (可选)', ''),
    ],
    layout: (p) => p.english.trim() ? [
      text('地名双语', p.title, 48, 52, 624, 110, C.white, { align: 'center', secondary: p.english, letterSpacing: 10 }),
    ] : [
      text('地名大字', p.title, 48, 72, 624, 134, C.white, { align: 'center', letterSpacing: p.title.length <= 4 ? 18 : 6 }),
    ],
  },
  {
    id: 'gb-altitude', name: '地点与海拔高度牌 (路18)', category: '一般道路与路名', standard: 'gb5768',
    size: [760, 360], board: board(C.blue, 'double', 20),
    fields: [field('title', '山口 / 地点名', '昆仑山口'), field('altitude', '海拔高度', '海拔 2247 m')],
    layout: (p) => [
      text('地点名', p.title, 48, 52, 664, 118, C.white, { align: 'center', letterSpacing: 12 }),
      text('海拔', p.altitude, 48, 224, 664, 72, C.white, { align: 'center', letterSpacing: 4 }),
    ],
  },
  {
    id: 'gb-lane-guide', name: '分道行驶车道指引牌', category: '一般道路与路名', standard: 'gb5768',
    size: [900, 380], board: board(C.blue, 'double', 18),
    fields: [
      direction('turn-left', 'lane1', '第 1 车道'),
      direction('up', 'lane2', '第 2 车道'),
      direction('up', 'lane3', '第 3 车道'),
      direction('turn-right', 'lane4', '第 4 车道'),
    ],
    layout: (p) => [
      ...[p.lane1, p.lane2, p.lane3, p.lane4].map((dir, i) =>
        arrow('车道 ' + (i + 1), 'gb5768', dir, 56 + i * 212, 104, 164)),
      ...[240, 452, 664].map((x) => shape('车道线 ' + x, x, 54, 6, 272, C.white, { kind: 'line', dashed: true })),
    ],
  },

  // ═══════════════════ 3. 设施与专用道 (2) ═══════════════════
  {
    id: 'gb-service-facility', name: '公共设施蓝底方牌 (路21)', category: '设施与专用道', standard: 'gb5768',
    size: [480, 540], board: board(C.blue, 'double', 24),
    fields: [
      choice('facility', '设施图标', '室内停车场', [
        '室内停车场', '港湾式停靠站', '飞机场', '医疗急救', '加油站', '充电站', '洗车保养', '人行天桥', '地下通道', '公交车站', '火车站', '轮渡码头',
        '错车道', '紧急停车带', '无障碍设施', '服务站', '停车点', '观景台', '应急避难', '超限检测站',
        '加气站', '加氢站', '收费站', '母婴室', '救援电话', '住宿', '餐饮', '卫生间', '维修', '商店',
      ]),
      field('label', '底部文字 / 距离 (可选)', '前方 200 m'),
    ],
    layout: (p) => {
      const map: Record<string, string> = {
        室内停车场: 'gb-indoor-parking', 港湾式停靠站: 'gb-bus-bay', 飞机场: 'departures', 医疗急救: 'gb-hospital',
        加油站: 'gb-fuel', 充电站: 'gb-ev-charge', 洗车保养: 'gb-car-wash', 人行天桥: 'footbridge',
        地下通道: 'underpass', 公交车站: 'bus', 火车站: 'rail', 轮渡码头: 'ferry',
        错车道: 'gb-emergency-bay', 紧急停车带: 'gb-emergency-bay', 无障碍设施: 'wheelchair', 服务站: 'information',
        停车点: 'parking', 观景台: 'viewpoint', 应急避难: 'emergency-exit', 超限检测站: 'gb-weighing',
        加气站: 'gb-cng', 加氢站: 'gb-hydrogen', 收费站: 'gb-toll-canopy', 母婴室: 'gb-nursery', 救援电话: 'emergency-phone',
        住宿: 'gb-hotel', 餐饮: 'gb-restaurant', 卫生间: 'restroom', 维修: 'gb-repair', 商店: 'shop',
      }
      const hasLabel = Boolean(p.label.trim())
      return [
        icon(map[p.facility] ?? 'gb-indoor-parking', 96, hasLabel ? 62 : 116, 288, C.white, p.facility),
        ...(hasLabel ? [text('底部文字', p.label, 40, 396, 400, 62, C.white, { align: 'center' })] : []),
      ]
    },
  },
  {
    id: 'gb-bus-lane', name: '专用车道标志 (公交/BRT/非机动)', category: '设施与专用道', standard: 'gb5768',
    size: [520, 560], board: board(C.blue, 'double', 24),
    fields: [
      choice('kind', '车道类型', '公交专用道', ['公交专用道', '快速公交 BRT', '非机动车道']),
      field('title', '中文标题', '公交专用'), field('time', '专用时段', '7:00—9:00  17:00—19:00'),
    ],
    layout: (p) => {
      const sym = p.kind === '非机动车道' ? 'bicycle' : p.kind === '快速公交 BRT' ? 'brt' : 'bus'
      return [
        icon(sym, 140, 54, 240, C.white, p.kind),
        text('专用标题', p.title, 44, 326, 432, 74, C.white, { align: 'center', letterSpacing: 6 }),
        text('专用时段', p.time, 36, 436, 448, 38, C.yellow, { align: 'center' }),
      ]
    },
  },

  // ═══════════════════ 4. 旅游标志 (2) ═══════════════════
  {
    id: 'gb-tourism', name: '旅游区方向距离标志', category: '旅游标志', standard: 'gb5768',
    size: [920, 420], board: board(C.brown, 'double', 22),
    fields: [
      ...names('拙政园风景区', 'Humble Administrator’s Garden'),
      field('distance', '距离', '1.5 km'), direction('right'),
    ],
    layout: (p) => [
      icon('gb-scenic', 54, 126, 152, C.white, '景点符号'),
      text('景区名称', p.title, 234, 96, 480, 68, C.white, { secondary: p.english }),
      text('距离', p.distance, 234, 278, 420, 58, C.white),
      arrow('景区方向', 'gb5768', p.direction, 738, 138, 138),
    ],
  },
  {
    id: 'gb-tourism-icons', name: '旅游区设施标志', category: '旅游标志', standard: 'gb5768',
    size: [480, 540], board: board(C.brown, 'double', 24),
    fields: [
      choice('kind', '旅游设施', '旅游问询处', ['旅游问询处', '风景区', '徒步游览', '露营地', '住宿宾馆', '观景台', '景区餐饮', '景区停车',
        ...gbCatalog.filter((entry) => entry.category === 'tourism' && entry.layout === 'facility').map((entry) => entry.name)]),
      field('label', '名称 / 距离', '问询处 · 100 m'),
    ],
    layout: (p) => {
      const map: Record<string, string> = {
        旅游问询处: 'information', 风景区: 'gb-scenic', 徒步游览: 'gb-hiking', 露营地: 'gb-camping',
        住宿宾馆: 'gb-hotel', 观景台: 'viewpoint', 景区餐饮: 'gb-restaurant', 景区停车: 'parking',
      }
      return [
        icon(map[p.kind] ?? gbCatalog.find((entry) => entry.category === 'tourism' && entry.name === p.kind)?.symbol ?? 'information', 96, 66, 288, C.white, p.kind),
        text('设施名', p.label, 38, 402, 404, 56, C.white, { align: 'center' }),
      ]
    },
  },

  // ═══════════════════ 5. 禁令·警告·指示 (5) ═══════════════════
  {
    id: 'gb-prohibition', name: '禁令标志全集', category: '禁令·警告·指示', standard: 'gb5768',
    size: [480, 480], board: board('transparent'),
    fields: [
      choice('kind', '禁令类型', '最高限速', [
        '最高限速', '解除限速', '停车让行 (停)', '减速让行 (让)', '禁止驶入', '禁止通行',
        '限制高度', '限制质量', '禁止左转', '禁止右转', '禁止掉头', '禁止停车', '禁止鸣喇叭',
        ...prohibitionChoices.ids,
      ], prohibitionChoices.labels),
      field('value', '限速 / 限高 / 限重数值', '80'),
    ],
    layout: (p) => {
      const k = p.kind
      const catalog = gbCatalogById.get(k)
      if (catalog?.category === 'prohibition') return fitGbLayers(catalog, p, [480, 480])
      if (k === '停车让行 (停)') {
        return [
          shape('红八角外框', 22, 22, 436, 436, C.red, { kind: 'octagon', stroke: C.white, strokeWidth: 16 }),
          text('停字', '停', 60, 124, 360, 210, C.white, { align: 'center' }),
        ]
      }
      if (k === '减速让行 (让)') {
        return [
          shape('倒三角红边', 30, 36, 420, 396, C.white, { kind: 'inverted-triangle', stroke: C.red, strokeWidth: 34 }),
          text('让字', '让', 100, 96, 280, 146, C.black, { align: 'center' }),
        ]
      }
      if (k === '解除限速') return [badge('解除限速', 'gb-end-limit', p.value || '80', 20, 20, 440, 440, C.white, C.black)]
      if (k === '限制高度') return [badge('限制高度', 'gb-height-limit', p.value.includes('m') ? p.value : (p.value || '4.5') + 'm', 20, 20, 440, 440, C.white, C.black, undefined, C.red)]
      if (k === '限制质量') return [badge('限制质量', 'gb-weight-limit', p.value.includes('t') ? p.value : (p.value || '20') + 't', 20, 20, 440, 440, C.white, C.black, undefined, C.red)]
      if (k === '禁止驶入') {
        return [
          shape('红圆底', 20, 20, 440, 440, C.red, { kind: 'ellipse' }),
          shape('白色横杠', 88, 206, 304, 68, C.white, { radius: 6 }),
        ]
      }
      if (k === '禁止通行') {
        return [shape('红圈白底', 44, 44, 392, 392, C.white, { kind: 'ellipse', stroke: C.red, strokeWidth: 48 })]
      }
      if (k === '禁止停车') {
        return [
          shape('蓝底红圈', 44, 44, 392, 392, C.blue, { kind: 'ellipse', stroke: C.red, strokeWidth: 44 }),
          { ...shape('斜杠1', 70, 222, 340, 36, C.red), rotation: 45 },
          { ...shape('斜杠2', 70, 222, 340, 36, C.red), rotation: -45 },
        ]
      }
      if (k === '禁止左转' || k === '禁止右转' || k === '禁止掉头') {
        const dir = k === '禁止左转' ? 'turn-left' : k === '禁止右转' ? 'turn-right' : 'u-turn'
        return [
          shape('红圈白底', 44, 44, 392, 392, C.white, { kind: 'ellipse', stroke: C.red, strokeWidth: 42 }),
          arrow('黑箭头', 'gb5768', dir, 126, 124, 228, C.black),
          { ...shape('禁令斜杠', 64, 224, 352, 34, C.red), rotation: 45 },
        ]
      }
      if (k === '禁止鸣喇叭') {
        return [
          shape('红圈白底', 44, 44, 392, 392, C.white, { kind: 'ellipse', stroke: C.red, strokeWidth: 42 }),
          icon('gb-horn', 120, 124, 240, C.black, '喇叭'),
          { ...shape('禁令斜杠', 64, 224, 352, 34, C.red), rotation: 45 },
        ]
      }
      return [badge('最高限速', 'gb-limit', p.value || '80', 20, 20, 440, 440, C.white, C.black, undefined, C.red)]
    },
  },
  {
    id: 'gb-warning', name: '警告标志全集', category: '禁令·警告·指示', standard: 'gb5768',
    size: [480, 460], board: board('transparent'),
    fields: [
      choice('kind', '警告类型', '注意危险', [
        '注意危险', '十字交叉', 'T形交叉', '环形交叉', '向左急弯', '向右急弯', '连续弯路',
        '注意行人', '注意儿童', '注意动物', '注意信号灯', '道路施工', '双向交通', '两侧变窄',
        '陡坡', '易滑路面', '注意落石', '注意横风', '路面不平', '铁路道口', '隧道警告', '高压危险',
        ...warningChoices.ids,
      ], warningChoices.labels),
      field('value', '坡度 / 速度 / 距离（可选）', ''),
    ],
    layout: (p) => {
      const catalog = gbCatalogById.get(p.kind)
      if (catalog?.category === 'warning') return fitGbLayers(catalog, p, [480, 460])
      const symbolMap: Record<string, string> = {
        十字交叉: 'gb-crossroad', T形交叉: 'gb-t-junction', 环形交叉: 'gb-roundabout-warn',
        向左急弯: 'gb-sharp-left', 向右急弯: 'gb-sharp-right', 连续弯路: 'gb-winding',
        注意行人: 'crosswalk', 注意儿童: 'gb-children', 注意动物: 'gb-animals',
        注意信号灯: 'gb-traffic-light', 道路施工: 'gb-roadwork', 双向交通: 'gb-two-way',
        两侧变窄: 'gb-narrow-road', 陡坡: 'gb-steep-slope', 易滑路面: 'gb-slippery',
        注意落石: 'gb-falling-rocks', 注意横风: 'gb-crosswind', 路面不平: 'gb-bump',
        铁路道口: 'gb-railway', 隧道警告: 'gb-tunnel', 高压危险: 'electrical',
      }
      const sym = symbolMap[p.kind]
      return [
        shape('黄底黑边三角', 34, 36, 412, 388, C.warnYellow, { kind: 'triangle', stroke: C.black, strokeWidth: 26 }),
        sym
          ? icon(sym, 152, 186, 176, C.black, p.kind)
          : text('感叹号', '!', 60, 174, 360, 188, C.black, { align: 'center' }),
      ]
    },
  },
  {
    id: 'gb-mandatory', name: '指示标志全集', category: '禁令·警告·指示', standard: 'gb5768',
    size: [480, 480], board: board('transparent'),
    fields: [
      choice('kind', '指示类型', '直行', [
        '直行', '向左转弯', '向右转弯', '靠右侧行驶', '环岛行驶', '允许掉头', '最低限速', '人行横道', '单行路', '停车场 P',
        ...mandatoryChoices.ids,
      ], mandatoryChoices.labels),
      field('value', '最低限速值', '60'),
    ],
    layout: (p) => {
      const k = p.kind
      const catalog = gbCatalogById.get(k)
      if (catalog?.category === 'mandatory') return fitGbLayers(catalog, p, [480, 480])
      if (k === '最低限速') return [badge('最低限速', 'gb-min-speed', p.value || '60', 20, 20, 440, 440, C.blue, C.white, undefined, C.white)]
      if (k === '停车场 P') {
        return [
          shape('蓝底方牌', 24, 24, 432, 432, C.blue, { kind: 'double-border', radius: 26, stroke: C.white }),
          icon('parking', 100, 96, 280, C.white, '停车场'),
        ]
      }
      if (k === '人行横道') {
        return [
          shape('蓝底方牌', 24, 24, 432, 432, C.blue, { radius: 24, stroke: C.white, strokeWidth: 10 }),
          shape('内部白三角', 76, 86, 328, 304, C.white, { kind: 'triangle' }),
          icon('crosswalk', 164, 204, 152, C.black, '行人'),
        ]
      }
      if (k === '单行路') {
        return [
          shape('蓝底横牌', 14, 118, 452, 244, C.blue, { kind: 'double-border', radius: 20, stroke: C.white }),
          arrow('单行箭头', 'gb5768', 'right', 140, 148, 196, C.white),
        ]
      }
      const dirMap: Record<string, string> = {
        直行: 'up', 向左转弯: 'turn-left', 向右转弯: 'turn-right', 靠右侧行驶: 'down-right', 环岛行驶: 'roundabout', 允许掉头: 'u-turn',
      }
      return [
        shape('蓝底圆牌', 20, 20, 440, 440, C.blue, { kind: 'ellipse', stroke: C.white, strokeWidth: 12 }),
        arrow('指示箭头', 'gb5768', dirMap[k] ?? 'up', 100, 100, 280, C.white),
      ]
    },
  },
  {
    id: 'gb-road-shield', name: '独立道路编号牌 (G/S/X/Y)', category: '禁令·警告·指示', standard: 'gb5768',
    size: [480, 480], board: board('transparent'),
    fields: [
      choice('kind', '道路级别', '国家高速', ['国家高速', '省级高速', '国道 (红底)', '省道 (黄底)', '县道 (白底 X)', '乡道 (白底 Y)']),
      field('code', '编号', 'G2'),
    ],
    layout: (p) => {
      if (p.kind === '国道 (红底)') return [badge('国道编号', 'gb-national', p.code || 'G105', 36, 110, 408, 260, C.natRed, C.white)]
      if (p.kind === '省道 (黄底)') return [badge('省道编号', 'gb-provincial', p.code || 'S203', 36, 110, 408, 260, C.warnYellow, C.black)]
      if (p.kind === '县道 (白底 X)') return [badge('县道编号', 'gb-county', p.code || 'X008', 36, 110, 408, 260, C.white, C.black)]
      if (p.kind === '乡道 (白底 Y)') return [badge('乡道编号', 'gb-county', p.code || 'Y002', 36, 110, 408, 260, C.white, C.black)]
      const prov = p.kind === '省级高速'
      return [badge('高速编号', 'gb-expressway', p.code || (prov ? 'S20' : 'G2'), 64, 44, 352, 392, C.green, C.white,
        prov ? '省级高速' : '国家高速', prov ? C.yellow : C.red)]
    },
  },
  {
    id: 'gb-auxiliary', name: '辅助说明标志 (辅1~29)', category: '禁令·警告·指示', standard: 'gb5768',
    size: [640, 240], board: board(C.white, 'single', 16, C.black),
    fields: [
      choice('preset', '辅助说明类型', '时间范围', ['时间范围', '前方距离', '区间方向', '车型限定', '自定义']),
      field('line1', '第一行说明', '7:00—19:00'),
      field('line2', '第二行说明 (可选)', '除公交车外'),
    ],
    layout: (p) => {
      const has2 = Boolean(p.line2.trim())
      return [
        shape('辅助黑框', 12, 12, 616, 216, 'transparent', { stroke: C.black, strokeWidth: 8, radius: 12 }),
        ...(p.preset === '区间方向' ? [
          arrow('左方向', 'gb5768', 'left', 38, 76, 86, C.black),
          text('中间文字', p.line1, 136, 74, 368, 86, C.black, { align: 'center' }),
          arrow('右方向', 'gb5768', 'right', 516, 76, 86, C.black),
        ] : has2 ? [
          text('说明1', p.line1, 36, 38, 568, 70, C.black, { align: 'center' }),
          text('说明2', p.line2, 36, 128, 568, 62, C.black, { align: 'center' }),
        ] : [
          text('说明文字', p.line1, 36, 70, 568, 92, C.black, { align: 'center' }),
        ]),
      ]
    },
  },
  ...additionalGbTemplates(),
]

function additionalGbTemplates(): Template[] {
  const presets: [string, string, string, [number, number]][] = [
    ['gb-notice', 'notice-1', '告示标志（17 种）', [740, 520]],
    ['gb-kilometer-post', 'expressway-62', '高速公路柱式里程牌', [360, 540]],
    ['gb-hectometer', 'expressway-64', '高速公路百米牌', [480, 480]],
    ['gb-zone-speed-limit', 'prohibition-43', '区域限制速度', [420, 540]],
    ['gb-zone-end-speed-limit', 'prohibition-44', '解除区域限制速度', [420, 540]],
    ['gb-work-detour', 'road-guide-example-detour', '施工绕行指路', [480, 480]],
    ['gb-vehicle-prohibition', 'prohibition-9', '禁止车型驶入', [480, 480]],
    ['gb-hov-lane', 'mandatory-30', '多乘员车辆专用车道', [620, 480]],
    ['gb-tidal-lane', 'warning-39', '注意潮汐车道', [480, 440]],
    ['gb-runaway-lane', 'warning-43', '避险车道预告', [650, 500]],
    ['gb-dead-end', 'road-guide-25', '此路不通', [480, 480]],
    ['gb-alignment-chevron', 'warning-46', '线形诱导标', [400, 600]],
    ['gb-dual-exit', 'expressway-50', '连续双出口预告', [960, 540]],
    ['gb-width-limit', 'prohibition-35', '限制宽度', [480, 480]],
    ['gb-axle-limit', 'prohibition-38', '限制轴重', [480, 480]],
    ['gb-expressway-service-icons', 'expressway-75', '服务区设施组合预告', [960, 560]],
    ['gb-ev-identification', 'road-guide-12e', '电动汽车充电站识别', [480, 480]],
    ['gb-work-notice', 'warning-37', '交通事故管理', [480, 440]],
  ]
  const categories: Partial<Record<GbCategory, string>> = {
    notice: '告示标志', expressway: '高速指路', 'road-guide': '一般道路与路名',
  }
  return presets.map(([id, entryId, name, size]) => {
    const base = gbCatalogById.get(entryId)!
    const doc = createGbSign(entryId, name, id)
    const fields: Template['fields'] = []
    if (base.category === 'notice' || id === 'gb-vehicle-prohibition') {
      const options = gbCatalog.filter((entry) =>
        base.category === 'notice' ? entry.category === 'notice' : entry.category === 'prohibition' && entry.symbol && entry.layout === 'prohibited')
      fields.push(choice('entry', '版式', entryId, options.map((entry) => entry.id),
        Object.fromEntries(options.map((entry) => [entry.id, `${entry.code} · ${entry.name}`]))))
    }
    if (base.text || base.category === 'notice') fields.push(field('text', '文字（用 | 换行）', base.category === 'notice' ? '' : doc.text))
    if (base.category === 'notice') fields.push(field('frame', '边框颜色 HEX', '#171717'))
    if (base.route) fields.push(field('route', '道路编号', doc.route))
    if (base.value || base.layout === 'post' || base.layout === 'hectometer' || id === 'gb-hov-lane') {
      fields.push(field('value', base.layout === 'post' || base.layout === 'hectometer' ? '里程数' : '数值', doc.value))
    }
    if (base.layout === 'hectometer') fields.push(field('exit', '公里数', doc.exit))
    if (base.direction) fields.push(direction(doc.direction))
    if (base.layout === 'service') {
      fields.push(field('english', '英文', doc.english))
      fields.push(field('facilities', '设施 ID（逗号分隔）', doc.facilities.join(',')))
    }
    if (base.layout === 'stack') fields.push(field('destinations', '地点|距离（分号分隔）', '苏州|2 km;无锡|4 km'))
    return {
      id, name, category: categories[base.category] ?? '禁令·警告·指示', standard: 'gb5768', size, board: board('transparent'), fields,
      layout: (parameters) => fitGbLayers(gbCatalogById.get(parameters.entry) ?? base, parameters, size),
    }
  })
}
function catalogChoices(category: GbCategory) {
  const entries = gbCatalog.filter((entry) => entry.category === category)
  return {
    ids: entries.map((entry) => entry.id),
    labels: Object.fromEntries(entries.map((entry) => [entry.id, `${entry.code} · ${entry.name}`])),
  }
}

function fitGbLayers(entry: GbCatalogEntry, parameters: Record<string, string>, size: [number, number]): SceneNode[] {
  const doc = createGbSign(entry.id, entry.name, 'gb-template')
  for (const key of ['text', 'english', 'route', 'exit', 'value'] as const) {
    if (parameters[key] !== undefined && (parameters[key] !== '' || key === 'english')) {
      doc[key] = key === 'text' ? parameters[key].replace(/\|/g, '\n') : parameters[key]
    }
  }
  doc.direction = directions.find((dir) => dir === parameters.direction) ?? doc.direction
  if (/^#[0-9a-f]{6}$/i.test(parameters.frame ?? '')) doc.frameColor = parameters.frame
  if (parameters.facilities !== undefined) {
    const ids = new Set(parameters.facilities.split(/\s*,\s*/))
    doc.facilities = gbServiceFacilities.filter((item) => ids.has(item.id)).map((item) => item.id)
  }
  if (parameters.destinations) {
    const rows = parameters.destinations.split(/[\n;；]/).filter(Boolean).slice(0, 5).map((line, index) => {
      const [name, distance = ''] = line.split('|')
      return { name, distance, direction: doc.rows[index % doc.rows.length].direction }
    })
    if (rows.length >= 2) doc.rows = rows
  }
  const scene = buildGbSignScene(doc, false)
  const scale = Math.min(size[0] * .94 / scene.width, size[1] * .94 / scene.height)
  const dx = (size[0] - scene.width * scale) / 2
  const dy = (size[1] - scene.height * scale) / 2
  return scene.nodes.map((node) => {
    const fit = { ...node, x: dx + node.x * scale, y: dy + node.y * scale, width: node.width * scale, height: node.height * scale }
    if (fit.type === 'text') fit.fontSize *= scale
    if (fit.type === 'shape' && fit.radius !== undefined) fit.radius *= scale
    if (fit.type === 'shape' && fit.strokeWidth !== undefined) fit.strokeWidth *= scale
    return fit
  })
}
