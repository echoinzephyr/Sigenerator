import {
  C, arrow, badge, board, bounds, choice, direction, field, icon, jrColors, jrLineColors, mtrColors, names,
  parseLines, shape, shanghaiColors, shanghaiLineBadge, shLineBoxRatio, text, type Template,
} from './helpers'
import { findLine, linesBySystem, stationDatabase } from '../studio/data/stationDatabase'
import { jrTrainTypes } from '../studio/types/studio'
import { contrastOutline } from '../renderer/SignSvgRenderer'

const shLine = (value = '2') => choice('line', '线路', value, Object.keys(shanghaiColors))
const mtrLine = (value = '港島綫', key = 'line', label = '线路') => choice(key, label, value, Object.keys(mtrColors))
const jrLineLabels = Object.fromEntries(linesBySystem('jr').map((line) => [line.code, `${line.code} · ${line.cn}`]))
const jrLine = (key: string, label: string, value: string) => choice(key, label, value, Object.keys(jrLineColors), jrLineLabels)
const jrServiceColors = Object.fromEntries(Object.entries(jrTrainTypes).map(([name, service]) => [name, service.color]))
const tableRule = (id: string, y: number, width: number, color: string) => shape(id, 36, y, width - 72, 2, color)
const mosaicStations = stationDatabase.filter(({ system }) => system === 'mtr')
const mosaicColor = (id: string) => mosaicStations.find((station) => station.id === id)?.stationColor ?? '#1c1e22'

function directoryFields(exit: string, local: string, english: string, index: number, codeLabel = '出口', placeLabel = '地标') {
  return [field(`exit${index}`, `${codeLabel} ${index}`, exit), field(`local${index}`, `${placeLabel} ${index}`, local),
    field(`english${index}`, `${placeLabel} ${index} 英文`, english)]
}

function directoryRows(p: Record<string, string>, options: { width: number; start: number; ink: string; rule: string; system: 'shanghai-metro' | 'mtr' | 'jr'; floors?: boolean }) {
  const { width, start, ink, rule, system } = options
  const kind = options.floors ? 'metro-line' : system === 'mtr' ? 'mtr-exit' : 'exit-sign'
  const badgeColor = options.floors ? '#07466a' : system === 'jr' ? C.ink : C.yellow
  const badgeInk = options.floors ? C.white : system === 'jr' ? C.yellowJR : C.ink
  return [1, 2, 3].flatMap((index) => {
    const y = start + (index - 1) * 84
    return [
      tableRule(`分隔线 ${index}`, y, width, rule),
      badge(`${options.floors ? '樓層' : '出口'} ${index}`, kind, p[`exit${index}`], 36, y + 14, 106, 56, badgeColor, badgeInk),
      text(`目的地 ${index}`, p[`local${index}`], 166, y + 17, width - 202, 30, ink, { secondary: p[`english${index}`] }),
    ]
  })
}

const vectorPath = (id: string, path: string, x: number, y: number, w: number, h: number, color: string, stroke?: string, strokeWidth?: number) =>
  ({ ...shape(id, x, y, w, h, color, { kind: 'path', stroke, strokeWidth }), path })

function dbLineBoxes(lines: string[], x: number, y: number, a: number) {
  const nodes = lines.flatMap((code, i) => {
    const route = findLine('shanghai', code)
    const w = a * shLineBoxRatio(code)
    const nodes = [
      shape('线路色块 ' + i, x, y, w, a, route.color),
      text('线路编号 ' + i, code, x, y + a * 0.05, w, a * 0.9, route.darkText ? C.black : C.white, { align: 'center', bold: false, font: 'Arial' }),
    ]
    x += w + 0.15 * a
    return nodes
  })
  return { nodes, labelX: x - a * 0.15 + a * 0.2 }
}

const shExternalChevron = 'M95 0H64L5 50L64 100H95L36 50Z'
const shRescueLeft = 'M100 0H12L0 50L12 100H100Z'
const shRescueRight = 'M0 0H88L100 50L88 100H0Z'
const shFloorShape = 'M47.5 1.6Q50 0 52.5 1.6L98 29Q100 31 96 32H83Q81 32 81 34V95Q81 98 77 98H23Q19 98 19 95V34Q19 32 17 32H4Q0 32 2 29Z'

const shFloorInset = 'M48.5 2.8Q50 1.9 51.5 2.8L95.5 28.4Q98 30.5 94.7 30.7H83Q79.4 30.7 79.4 34V95Q79.4 96.8 77 96.8H23Q20.6 96.8 20.6 95V34Q20.6 30.7 17 30.7H5.3Q2 30.5 4.5 28.4Z'

const shDbTemplates: Template[] = [
  {
    id: 'sh-db-pole-external', name: '上海规范 · 站外蓝底导向牌', category: 'DB31/T 1104 载体', standard: 'shanghai-metro',
    size: [1640, 420], board: board(C.shOutside),
    fields: [...names('申江路', 'Shenjiang Road'), field('lines', '线路（1–4 条）', '2,12,22'),
      field('distance', '步行距离', '50m'), choice('direction', '方向', 'left', ['left', 'right'])],
    layout: (p) => {
      const lines = parseLines(p.lines, 4)
      const codes = lines.length ? lines : ['12']
      const route = findLine('shanghai', codes[0])
      const numbered = codes.every((code) => /^\d{1,2}$/.test(code))
      const right = p.direction === 'right'
      const start = right ? 35 : 200
      const boxes = dbLineBoxes(numbered ? codes : [], start + 500, 46, 142)
      const suffix = numbered ? '号线' : route.cn
      const english = numbered ? 'Line ' + codes.join(',') : route.en
      const name = p.title.trim()
      return [
        shape('白边', 16, 16, 1608, 388, C.shOutside, { stroke: C.white, strokeWidth: 10 }),
        vectorPath('方向', right ? 'M5 0H36L95 50L36 100H5L64 50Z' : shExternalChevron,
          right ? 1455 : 37, 46, 145, 328, C.white),
        shape('地铁图符底', start, 46, 330, 328, C.white),
        icon(numbered ? 'subway' : route.suburban ? 'sh-suburban-rail' : route.accent ? 'sh-maglev' : 'subway',
          start + 18, 63, 294, C.shOutside, '国标地铁图符'),
        shape('申通标底', start + 348, 46, 142, 142, C.white),
        icon('sh-metro-mark', start + 354, 52, 130, C.shMark),
        ...boxes.nodes,
        text('线路名称', suffix, numbered ? boxes.labelX : start + 506, 76, 150, 71),
        text('线路英文', english, start + 348, 203, 520, 55, C.white, { font: 'Arial', bold: false }),
        text('站名', name && !name.endsWith('站') ? name + '站' : name, start + 348, 286, 405, 59),
        text('英文站名', p.english, start + 348, 348, 570, 24, C.white, { font: 'Arial', bold: false }),
        shape('白色距离胶囊', right ? 1170 : 1320, 297, 230, 66, C.white, { radius: 14 }),
        text('距离', p.distance, right ? 1170 : 1320, 304, 230, 53, C.shOutside, { align: 'center', font: 'Arial', bold: false }),
      ]
    },
  },
  {
    id: 'sh-db-fire-rescue', name: '上海规范 · 消防救援专用通道牌', category: 'DB31/T 1104 载体', standard: 'shanghai-metro',
    size: [1640, 360], board: board('transparent'),
    fields: [field('title', '标识文字', '车站消防救援专用通道'), choice('direction', '方向', 'left', ['left', 'right'])],
    layout: (p) => {
      const right = p.direction === 'right'
      const d = right ? shRescueRight : shRescueLeft
      return [
        vectorPath('消防救援牌面', d, 0, 0, 1640, 360, C.shMark),
        vectorPath('白色外线', d, 14, 14, 1612, 332, C.white),
        vectorPath('红色外框', d, 25, 24, 1590, 312, C.shMark),
        vectorPath('白色内线', d, 53, 42, 1534, 276, C.white),
        vectorPath('红色文字区', d, 73, 60, 1494, 240, C.shMark),
        text('车站消防救援专用通道', p.title, right ? 64 : 220, 90, 1345, 166, C.white, { align: 'center', bold: false }),
      ]
    },
  },
  {
    id: 'sh-db-entrance-pos', name: '上海规范 · 入口位置标识', category: 'DB31/T 1104 载体', standard: 'shanghai-metro',
    size: [1400, 300], board: board(C.shDark),
    fields: [...names('申江路站', 'Shenjiang Road Station'), field('lines', '地铁线路', '12,21'),
      field('gate', '出入口编号', '3'), direction('right')],
    layout: (p) => {
      const lines = parseLines(p.lines, 4).filter((line) => /^\d{1,2}$/.test(line))
      const boxes = dbLineBoxes(lines.length ? lines : ['12'], 161, 30, 71)
      return [
        icon('sh-metro-mark', 34, 28, 107, C.white),
        ...boxes.nodes,
        text('号线', '号线', boxes.labelX, 38, 90, 40),
        text('英文线路', 'Line ' + (lines.length ? lines.join(',') : '12'), 161, 107, 480, 25, C.white, { font: 'Arial' }),
        text('站名', p.title, 36, 149, 845, 70),
        text('英文站名', p.english, 36, 229, 835, 32, C.white, { font: 'Arial' }),
        shape('分隔', 889, 42, 3, 214, C.white),
        text('号口', p.gate, 940, 59, 155, 166, C.shYellow, { font: 'Arial', bold: false, align: 'center' }),
        text('号口中文', '号口', 1093, 92, 140, 55, C.shYellow),
        text('号口英文', 'Gate', 1093, 156, 140, 30, C.shYellow, { font: 'Arial' }),
        arrow('出站方向', 'shanghai-metro', p.direction, 1254, 91, 96, C.shYellow),
      ]
    },
  },
  {
    id: 'sh-db-passage', name: '上海规范 · 外部连通道位置标识', category: 'DB31/T 1104 载体', standard: 'shanghai-metro',
    size: [1200, 250], board: board(C.shDark),
    fields: [...names('汉中路站', 'Hanzhong Road Station'), field('code', '连通道编号', 'A'), choice('mode', '通行方向', 'out', ['in', 'out'], { in: '进站', out: '出站' })],
    layout: (p) => {
      const ink = p.mode === 'in' ? C.white : C.shYellow
      return [
        text('连接地点', p.title, 38, 52, 650, 71, ink),
        text('英文地点', p.english, 38, 138, 650, 35, ink, { font: 'Arial', bold: false }),
        shape('分隔', 720, 45, 2, 160, ink),
        text('连通道', '连通道', 754, 78, 257, 55, ink),
        text('Passage', 'Passage', 754, 144, 257, 29, ink, { font: 'Arial' }),
        text('连通道编号', p.code, 986, 51, 174, 132, ink, { font: 'Arial', align: 'center', bold: false }),
      ]
    },
  },
  {
    id: 'sh-db-wall-strip', name: '上海规范 · 250 mm 墙面信息带', category: 'DB31/T 1104 载体', standard: 'shanghai-metro',
    size: [1420, 250], board: board(C.white),
    fields: [...names('售票处', 'Tickets'), direction('left'), choice('tone', '板面底色', 'white', ['white', 'dark'], { white: '白色', dark: '深灰' })],
    boardOverrides: (p) => ({ color: p.tone === 'dark' ? C.shDark : C.white }),
    layout: (p) => {
      const dark = p.tone === 'dark'
      const ink = dark ? C.white : C.shDark
      return [
        shape('上细线', 0, 0, 1420, 2, ink),
        shape('下细线', 0, 248, 1420, 2, ink),
        arrow('售票方向', 'shanghai-metro', p.direction, 36, 44, 160, ink),
        shape('售票图符细框', 233, 43, 162, 162, 'transparent', { stroke: ink, strokeWidth: 3 }),
        icon('tickets', 243, 53, 142, ink, '售票符号'),
        text('设施中文', p.title, 420, 50, 514, 91, ink, { bold: false }),
        text('设施英文', p.english, 420, 151, 514, 37, ink, { font: 'Arial', bold: false }),
        shape('卫生间图符细框', 1010, 43, 162, 162, 'transparent', { stroke: ink, strokeWidth: 3 }),
        icon('restroom', 1020, 53, 142, ink, '卫生间'),
        arrow('卫生间方向', 'shanghai-metro', 'right', 1218, 44, 160, ink),
      ]
    },
  },
  {
    id: 'sh-db-exit-totem', name: '上海规范 · 出入口信息组合立牌', category: 'DB31/T 1104 载体', standard: 'shanghai-metro',
    size: [800, 2000], board: board(C.shDark),
    fields: [field('exit', '出口编号', '3'), ...names('老沪闵路', 'Laohumin Road'), field('road2', '第二道路', '龙华寺'),
      field('english2', '第二道路英文', 'Longhua Temple'), direction('right')],
    layout: (p) => [
      text('巨型出口号', p.exit, 76, 90, 648, 875, C.shYellow, { align: 'center', font: 'Arial', bold: false }),
      text('出口中文', '出口', 72, 968, 418, 105, C.shYellow),
      text('出口英文', 'EXIT', 72, 1080, 418, 49, C.shYellow, { font: 'Arial' }),
      text('街道', p.title, 72, 1210, 485, 81, C.shYellow),
      text('街道英文', p.english, 72, 1299, 480, 42, C.shYellow, { font: 'Arial' }),
      text('第二道路', p.road2, 72, 1374, 480, 81, C.shYellow),
      text('第二道路英文', p.english2, 72, 1462, 480, 42, C.shYellow, { font: 'Arial' }),
      arrow('出口方向', 'shanghai-metro', p.direction, 573, 1218, 150, C.shYellow),
      shape('直梯框', 87, 1664, 148, 148, 'transparent', { stroke: C.shYellow, strokeWidth: 3 }),
      icon('elevator', 97, 1674, 128, C.shYellow, '直梯'),
      shape('卫生间框', 281, 1664, 148, 148, 'transparent', { stroke: C.white, strokeWidth: 3 }),
      icon('restroom', 291, 1674, 128, C.white, '卫生间'),
      shape('无障碍框', 475, 1664, 148, 148, 'transparent', { stroke: C.white, strokeWidth: 3 }),
      icon('wheelchair', 485, 1674, 128, C.white, '无障碍'),
    ],
  },
  {
    id: 'sh-db-floor-arrow', name: '上海规范 · 箭头形换乘地贴', category: 'DB31/T 1104 载体', standard: 'shanghai-metro',
    size: [1000, 1500], board: board('transparent'), fields: [shLine('13')],
    layout: (p) => {
      const line = findLine('shanghai', p.line)
      const ink = line.darkText ? C.shDark : C.white
      const numeric = /^\d+$/.test(line.code)
      return [
        vectorPath('地贴轮廓', shFloorShape, 0, 0, 1000, 1500, line.suburban ? '#c7c8c8' : C.shDark),
        vectorPath('线路色', shFloorInset, 0, 0, 1000, 1500, line.color),
        ...(numeric ? [
          text('线路编号', line.code, 190, 340, 620, 425, ink, { align: 'center', font: 'Arial', bold: false }),
          text('号线', '号线', 190, 792, 620, 212, ink, { align: 'center', bold: false }),
          text('线路英文', line.en, 190, 1072, 620, 124, ink, { align: 'center', font: 'Arial', bold: false }),
        ] : [
          text('线路名称', line.cn, 414, 326, 340, 188, ink, { vertical: true, bold: false }, 1030),
          { ...text('线路英文', line.en, 28, 734, 738, 74, ink, { align: 'center', font: 'Arial', bold: false }), rotation: 90 },
        ]),
      ]
    },
  },
]

export const shanghaiTemplates: Template[] = [
  ...shDbTemplates,
  // 1. 站厅综合导向牌
  {
    id: 'sh-concourse', name: '站厅综合导向牌', category: '站厅与换乘', standard: 'shanghai-metro', size: [960, 320], board: board(C.gray),
    fields: [...names('换乘 · 出站', 'Transfer · Exit'), field('lines', '换乘线路 (逗号分隔)', '1, 2, 8'),
      field('exit', '出口编号', '1'), direction()],
    layout: (p) => {
      const lines = parseLines(p.lines || '2')
      const firstColor = shanghaiColors[lines[0] ?? '2'] ?? C.blue
      const lineBadges = lines.map((line, idx) => shanghaiLineBadge('线路 ' + idx, line, 44 + idx * 88, 208, true))
      const exitX = 44 + lines.length * 88 + 18
      return [
        shape('线路色条', 0, 0, 960, 12, firstColor),
        text('目的地', p.title, 44, 42, 680, 62, C.white, { secondary: p.english }),
        ...lineBadges,
        shape('分栏竖线', exitX - 10, 212, 2, 68, '#5a606e'),
        badge('出口编号', 'exit-sign', p.exit, exitX + 6, 208, 78, 76, C.yellow, C.black),
        icon('elevator', Math.min(exitX + 106, 560), 218, 56, C.white, '直梯图标'),
        icon('wheelchair', Math.min(exitX + 176, 630), 218, 56, C.white, '无障碍图标'),
        icon('restroom', Math.min(exitX + 246, 700), 218, 56, C.white, '卫生间图标'),
        arrow('方向', 'shanghai-metro', p.direction, 786, 94, 130),
      ]
    },
  },
  // 2. 出入口出口总览牌
  {
    id: 'sh-exit', name: '出入口出口总览牌', category: '出入口与灯箱', standard: 'shanghai-metro', size: [820, 480], board: board(C.gray),
    fields: [...names('人民广场', 'People’s Square'), field('destination', '周边地标', '上海博物馆 / 上海大剧院'),
      field('destinationEn', '地标英文', 'Shanghai Museum / Shanghai Grand Theatre'), field('exit', '出口编号', '2')],
    layout: (p) => [
      shape('出口色带', 0, 0, 820, 10, C.yellow),
      badge('出口编号', 'exit-sign', p.exit, 46, 52, 146, 138, C.yellow, C.black),
      text('出口名称', p.title, 228, 60, 540, 64, C.white, { secondary: p.english }),
      shape('分隔线', 46, 232, 728, 2, '#5e6472'),
      text('周边地标', p.destination, 46, 266, 728, 42, C.white, { secondary: p.destinationEn }),
      icon('elevator', 46, 390, 52, C.white, '直梯'),
      icon('wheelchair', 112, 390, 52, C.white, '无障碍'),
      icon('bus', 178, 390, 52, C.white, '公交'),
    ],
  },
  // 3. 站台屏蔽门站点进度条
  {
    id: 'sh-platform-strip', name: '站台屏蔽门站点进度条', category: '站台与时刻', standard: 'shanghai-metro', size: [960, 290], board: board(C.white),
    fields: [field('previous', '前一站', '南京东路'), field('title', '当前站', '人民广场'), field('next', '后一站', '南京西路'),
      choice('line', '线路', '2', Object.keys(shanghaiColors)), field('transfers', '换乘线路 (逗号分隔)', '1, 8')],
    layout: (p) => {
      const transfers = parseLines(p.transfers || '1').map((line) => shanghaiColors[line] ?? C.blue)
      return [
        shanghaiLineBadge('线路编号', p.line, 44, 28, true),
        text('当前站', p.title, 180, 28, 640, 68, C.ink, { align: 'center' }),
        {
          ...bounds('站点进度', 42, 132, 876, 142), type: 'station-strip', variant: 'metro',
          previous: p.previous, current: p.title, next: p.next,
          lineColor: shanghaiColors[p.line] ?? C.blue, color: C.ink, transferColors: transfers,
        },
      ]
    },
  },
  // 4. 换乘通道指向牌
  {
    id: 'sh-transfer', name: '换乘通道指向牌', category: '站厅与换乘', standard: 'shanghai-metro', size: [960, 270], board: board(C.gray),
    fields: [...names('换乘', 'Transfer'), field('lines', '换乘线路 (逗号分隔)', '1, 8'), direction('left')],
    layout: (p) => {
      const lines = parseLines(p.lines || '1, 8')
      const badges = lines.map((line, idx) => shanghaiLineBadge('线路 ' + idx, line, 500 + idx * 92, 96, true))
      return [
        shape('顶部饰条', 0, 0, 960, 10, shanghaiColors[lines[0] ?? '1'] ?? C.blue),
        arrow('换乘箭头', 'shanghai-metro', p.direction, 42, 66, 142),
        text('换乘', p.title, 218, 60, 270, 66, C.white, { secondary: p.english }),
        ...badges,
        icon('transfer', 858, 104, 62, C.white, '换乘符号'),
      ]
    },
  },
  // 5. 站外立柱 / 吊挂站名牌
  {
    id: 'sh-station-board', name: '标准地铁站名灯箱', category: '出入口与灯箱', standard: 'shanghai-metro', size: [960, 320], board: board(C.white),
    fields: [...names('陆家嘴', 'Lujiazui'), field('lines', '途径线路 (逗号分隔)', '2, 14')],
    layout: (p) => {
      const lines = parseLines(p.lines || '2, 14')
      const primary = shanghaiColors[lines[0] ?? '2'] ?? C.blue
      return [
        shape('顶部线路色带', 0, 0, 960, 24, primary),
        icon('subway', 48, 86, 118, primary, '地铁符号'),
        text('中文站名', p.title, 198, 72, 500, 96, C.ink, { secondary: p.english }),
        ...lines.map((line, idx) => shanghaiLineBadge('线路 ' + idx, line, 742 + idx * 88, 122, true)),
        shape('底部色带', 0, 304, 960, 16, lines[1] ? shanghaiColors[lines[1]] ?? primary : primary),
      ]
    },
  },
  // 6. 首末班车时刻牌
  {
    id: 'sh-timetable', name: '首末班车时刻牌', category: '站台与时刻', standard: 'shanghai-metro', size: [860, 420], board: board(C.gray),
    fields: [
      choice('line', '线路', '2', Object.keys(shanghaiColors)),
      field('dir1', '方向 1', '往 浦东1号2号航站楼'), field('time1', '首/末班 1', '05:30  /  22:45'),
      field('dir2', '方向 2', '往 国家会展中心'), field('time2', '首/末班 2', '05:40  /  23:02'),
    ],
    layout: (p) => {
      const lineCol = shanghaiColors[p.line] ?? C.blue
      return [
        shape('顶部色条', 0, 0, 860, 12, lineCol),
        shanghaiLineBadge('线路标', p.line, 44, 38, true),
        text('标题', '首末班车时间', 148, 42, 520, 48, C.white, { secondary: 'First & Last Train Schedule' }),
        shape('分隔线1', 44, 146, 772, 2, '#4e5462'),
        text('方向1', p.dir1, 48, 178, 440, 38, C.white),
        text('时间1', p.time1, 496, 178, 316, 40, C.yellow, { align: 'right' }),
        shape('分隔线2', 44, 266, 772, 2, '#3b404c'),
        text('方向2', p.dir2, 48, 298, 440, 38, C.white),
        text('时间2', p.time2, 496, 298, 316, 40, C.yellow, { align: 'right' }),
      ]
    },
  },
  // 7. 站台车厢 / 候车门指引牌
  {
    id: 'sh-car-door', name: '站台车厢候车门指引', category: '站台与时刻', standard: 'shanghai-metro', size: [860, 300], board: board(C.white),
    fields: [
      choice('line', '线路', '2', Object.keys(shanghaiColors)), field('car', '当前车厢/屏蔽门', '3号车厢 · 12号门'),
      field('tip', '提示说明', '靠近无障碍电梯与换乘通道'), field('tipEn', '英文提示', 'Near Accessible Elevator & Transfer'),
    ],
    layout: (p) => {
      const col = shanghaiColors[p.line] ?? C.blue
      return [
        shape('顶部线路带', 0, 0, 860, 18, col),
        shanghaiLineBadge('线路', p.line, 44, 48, true),
        text('车厢号', p.car, 148, 52, 540, 56, C.ink),
        shape('分隔线', 44, 152, 772, 2, '#d1d5db'),
        icon('wheelchair', 48, 184, 68, col, '无障碍'),
        icon('elevator', 132, 184, 68, col, '直梯'),
        icon('transfer', 216, 184, 68, col, '换乘'),
        text('位置说明', p.tip, 312, 182, 504, 38, C.ink, { secondary: p.tipEn }),
      ]
    },
  },
  // 8. 超大黄底出口编号灯箱
  {
    id: 'sh-exit-lightbox', name: '大号黄底出口灯箱', category: '出入口与灯箱', standard: 'shanghai-metro', size: [540, 360], board: board(C.yellow),
    fields: [field('exit', '出口号', '1'), ...names('南京西路', 'West Nanjing Rd.')],
    layout: (p) => [
      shape('黑框内边', 14, 14, 512, 332, 'transparent', { stroke: C.black, strokeWidth: 8, radius: 10 }),
      text('大号出口数字', p.exit, 40, 34, 180, 178, C.black, { align: 'center' }),
      text('出口字样', '号口', 224, 66, 260, 74, C.black, { secondary: 'Exit ' + p.exit }),
      shape('横分隔线', 40, 232, 460, 4, C.black),
      text('街道名', p.title, 40, 250, 460, 42, C.black, { align: 'center', secondary: p.english }),
    ],
  },
  {
    id: 'sh-totem-pillar', name: '站外立柱综合总览牌', category: '出入口与灯箱', standard: 'shanghai-metro', size: [440, 1020], board: board(C.gray),
    fields: [...names('龙阳路', 'Longyang Road'), shLine(), field('lines', '换乘线路', '7, 16, 18, 磁浮'),
      field('exit', '入口编号', '2'), direction('up')],
    layout: (p) => [
      shape('顶部线色', 0, 0, 440, 20, shanghaiColors[p.line] ?? C.blue),
      icon('sh-metro-mark', 155, 55, 130),
      text('站名', p.title, 32, 210, 376, 65, C.white, { secondary: p.english, align: 'center' }),
      tableRule('上分隔线', 345, 440, '#606673'),
      text('线路标题', '换乘线路', 36, 373, 370, 32, C.white, { secondary: 'Connections' }),
      ...parseLines(p.lines, 4).map((line, i) => shanghaiLineBadge(`换乘 ${i + 1}`, line, 38 + (i % 2) * 182, 458 + Math.floor(i / 2) * 88, true)),
      tableRule('下分隔线', 654, 440, '#606673'),
      badge('入口编号', 'exit-sign', p.exit, 38, 692, 114, 100, C.yellow, C.ink),
      text('地铁入口', '地铁入口', 176, 700, 225, 37, C.white, { secondary: 'Metro Entrance' }),
      arrow('入口方向', 'shanghai-metro', p.direction, 157, 835, 126),
    ],
  },
  {
    id: 'sh-exit-directory', name: '出入口街道与地标目录', category: '出入口与灯箱', standard: 'shanghai-metro', size: [770, 450], board: board(C.gray),
    fields: [...names('静安寺 · 出口指南', 'Jing’an Temple · Exit Directory'),
      ...directoryFields('1', '静安寺', 'Jing’an Temple', 1), ...directoryFields('3', '南京西路', 'West Nanjing Road', 2),
      ...directoryFields('6', '静安公园', 'Jing’an Park', 3), direction('up')],
    layout: (p) => [
      shape('出口色带', 0, 0, 770, 12, C.yellow),
      text('目录标题', p.title, 36, 31, 591, 49, C.white, { secondary: p.english }),
      arrow('出口方向', 'shanghai-metro', p.direction, 647, 33, 78, C.yellow),
      ...directoryRows(p, { width: 770, start: 139, ink: C.white, rule: '#565d69', system: 'shanghai-metro' }),
    ],
  },
  {
    id: 'sh-ac-car', name: '强冷 / 弱冷车厢站台门贴', category: '站台与时刻', standard: 'shanghai-metro', size: [800, 264], board: board(C.white),
    fields: [shLine(), field('strong', '强冷车厢', '强冷车厢'), field('strongEn', '强冷标注', 'Cooler Car'),
      field('mild', '弱冷车厢', '弱冷车厢'), field('mildEn', '弱冷标注', 'Milder A/C Car'),
      direction('left', 'strongDirection', '强冷方向'), direction('right', 'mildDirection', '弱冷方向')],
    layout: (p) => [
      shape('上沿线路色', 0, 0, 800, 12, shanghaiColors[p.line] ?? C.blue),
      shape('强冷色块', 23, 34, 368, 207, '#005f9d', { radius: 10 }),
      shape('弱冷色块', 409, 34, 368, 207, '#22706e', { radius: 10 }),
      icon('sh-strong-cool', 47, 69, 76), icon('sh-weak-cool', 433, 69, 76),
      text('强冷车厢文字', p.strong, 138, 76, 229, 39, C.white, { secondary: p.strongEn }),
      text('弱冷车厢文字', p.mild, 524, 76, 229, 39, C.white, { secondary: p.mildEn }),
      arrow('强冷方向', 'shanghai-metro', p.strongDirection, 165, 160, 58),
      arrow('弱冷方向', 'shanghai-metro', p.mildDirection, 551, 160, 58),
    ],
  },
  {
    id: 'sh-platform-hanging', name: '站台悬挂双语方向灯箱', category: '站台与时刻', standard: 'shanghai-metro', size: [1060, 262], board: board(C.gray),
    fields: [...names('往浦东1号2号航站楼', 'To Pudong Airport Terminal 1 & 2'), shLine(), field('platform', '站台编号', '2'), direction('right')],
    layout: (p) => [
      shape('顶部主线色', 0, 0, 1060, 15, shanghaiColors[p.line] ?? C.blue),
      shanghaiLineBadge('线路徽标', p.line, 38, 43, true),
      text('站台号', p.platform, 36, 132, 114, 45, C.white, { align: 'center', secondary: '站台 Platform' }),
      shape('站台分隔线', 179, 42, 2, 169, '#717782'),
      text('开往目的地', p.title, 210, 74, 650, 60, C.white, { secondary: p.english }),
      arrow('站台方向', 'shanghai-metro', p.direction, 895, 66, 128),
    ],
  },
  {
    id: 'sh-transfer-distance', name: '换乘通道步行时间与距离', category: '站厅与换乘', standard: 'shanghai-metro', size: [1000, 252], board: board(C.gray),
    fields: [...names('换乘 11 号线', 'Transfer to Line 11'), shLine('11'), field('minutes', '步行分钟', '3'), field('meters', '步行距离（米）', '180'), direction('up-right')],
    layout: (p) => [
      shape('顶部主线色', 0, 0, 1000, 11, shanghaiColors[p.line] ?? C.blue),
      shanghaiLineBadge('换乘线路', p.line, 38, 64, true),
      text('换乘标题', p.title, 187, 53, 590, 55, C.white, { secondary: p.english }),
      shape('步行信息边框', 187, 154, 344, 61, 'transparent', { radius: 8, stroke: C.white, strokeWidth: 2 }),
      text('步行时间与距离', `约 ${p.minutes} 分钟 · ${p.meters} m`, 203, 169, 312, 30, C.white, { align: 'center' }),
      arrow('换乘方向', 'shanghai-metro', p.direction, 839, 63, 126),
    ],
  },
  {
    id: 'sh-white-modern', name: '新版白底综合导向', category: '站厅与换乘', standard: 'shanghai-metro', size: [1060, 280], board: board(C.white),
    fields: [...names('静安寺', 'Jing’an Temple'), shLine(), field('lines', '换乘线路', '7, 14'), field('exit', '出口编号', '1'), direction('right')],
    layout: (p) => [
      shape('线色带', 0, 0, 1060, 16, shanghaiColors[p.line] ?? C.blue),
      text('目的地', p.title, 40, 40, 738, 63, C.ink, { secondary: p.english }),
      ...parseLines(p.lines, 4).map((line, i) => shanghaiLineBadge(`换乘 ${i + 1}`, line, 40 + i * 140, 158)),
      shape('出口分隔', 626, 152, 2, 75, '#b7c0cb'),
      badge('出口号', 'exit-sign', p.exit, 651, 158, 68, 64, C.yellow, C.ink),
      icon('elevator', 742, 160, 59, C.ink),
      arrow('综合方向', 'shanghai-metro', p.direction, 897, 78, 118, C.ink),
    ],
  },
  {
    id: 'sh-maglev-guide', name: '磁浮与航站楼换乘导向', category: '站厅与换乘', standard: 'shanghai-metro', size: [1040, 270], board: board(C.gray),
    fields: [...names('磁浮列车', 'Maglev'), shLine('磁浮'), field('terminal', '航站楼', '浦东1号2号航站楼'),
      field('terminalEn', '航站楼英文', 'Pudong Airport Terminal 1 & 2'), direction('left')],
    layout: (p) => [
      shape('主线色条', 0, 0, 1040, 14, shanghaiColors[p.line] ?? '#00687f'),
      arrow('磁浮方向', 'shanghai-metro', p.direction, 46, 76, 106),
      icon('sh-maglev', 178, 60, 122),
      text('磁浮名', p.title, 320, 45, 650, 58, C.white, { secondary: p.english }),
      tableRule('航站楼分隔线', 155, 1040, '#606673'),
      icon('departures', 320, 176, 58),
      text('航站楼名', p.terminal, 400, 173, 597, 33, C.white, { secondary: p.terminalEn }),
    ],
  },
  {
    id: 'sh-service-notice', name: '运营调整与末班车告示', category: '站台与时刻', standard: 'shanghai-metro', size: [800, 426], board: board(C.white),
    fields: [...names('运营调整', 'Service Notice'), shLine('2'), field('period', '适用日期', '适用日期：____'),
      field('notice', '运营内容', '末班车时间有调整，请提前安排行程。'), field('noticeEn', '英文说明', 'The last train time has changed. Please plan ahead.'),
      field('lastTrain', '末班车时刻', '22:45')],
    layout: (p) => [
      shape('告示顶栏', 0, 0, 800, 134, C.gray),
      shanghaiLineBadge('线路', p.line, 37, 33, true),
      text('告示标题', p.title, 181, 27, 570, 50, C.white, { secondary: p.english }),
      text('适用日期', p.period, 37, 158, 726, 24, '#4c5969'),
      text('公告正文', p.notice, 37, 207, 726, 33, C.ink, { secondary: p.noticeEn }),
      shape('末班车信息底色', 37, 307, 726, 81, '#f3f5f8', { radius: 6 }),
      text('末班车标题', '末班车', 58, 321, 280, 28, C.ink, { secondary: 'Last Train' }),
      text('末班车时间', p.lastTrain, 366, 322, 375, 43, C.ink, { align: 'right' }),
    ],
  },
]

const mtrExitSplit: Template = {
  id: 'mtr-exit-split', name: '港鐵 · A3 / A4 分流出口燈箱', category: '出入口与设施', standard: 'mtr',
  size: [1280, 260], board: board(C.navy),
  fields: [
    field('exit1', '左側出口', 'A3'), field('title1', '左側地標', '何文田邨/愛民邨'), field('english1', '左側英文', 'Ho Man Tin Estate/Oi Man Estate'),
    field('exit2', '右側出口', 'A4'), field('title2', '右側地標', '朗賢峯'), field('english2', '右側英文', 'ONMANTIN'),
  ],
  layout: (p) => [
    arrow('左側方向', 'mtr', 'left', 28, 82, 96),
    badge('左側出口', 'mtr-exit', p.exit1, 145, 68, 112, 124, C.yellow, C.black),
    text('左側地標', p.title1, 285, 69, 316, 49, C.white, { secondary: p.english1 }),
    shape('分隔', 639, 46, 2, 168, C.white),
    badge('右側出口', 'mtr-exit', p.exit2, 676, 68, 112, 124, C.yellow, C.black),
    text('右側地標', p.title2, 816, 69, 302, 49, C.white, { secondary: p.english2 }),
    arrow('右側方向', 'mtr', 'right', 1156, 82, 96),
  ],
}

export const mtrTemplates: Template[] = [
  mtrExitSplit,
  {
    id: 'mtr-accessible-guide', name: '港鐵 · 暢通易達設施導向', category: '出入口与设施', standard: 'mtr',
    size: [960, 250], board: board(C.navy),
    fields: [...names('暢通易達洗手間', 'Accessible Toilet'), direction()],
    layout: (p) => [
      icon('mtr-accessible-toilet', 38, 44, 158, C.white, '暢通易達設施'),
      text('設施名稱', p.title, 231, 49, 540, 67, C.white, { secondary: p.english }),
      arrow('方向', 'mtr', p.direction, 786, 58, 134),
    ],
  },
  // 1. 经典马赛克站名牌
  {
    id: 'mtr-mosaic', name: '经典马赛克站名牌', category: '站名与月台', standard: 'mtr', size: [960, 420], board: { ...board('#0071ce'), mosaic: true },
    fields: [...names('中環', 'Central'), choice('line', '线路', '港島綫', Object.keys(mtrColors)), { key: 'mosaic', label: '马赛克瓷砖', value: true }],
    boardOverrides: (p) => ({ color: mtrColors[p.line] ?? '#0071ce', mosaic: p.mosaic === 'true' }),
    layout: (p) => [
      text('中文站名', p.title, 60, 42, 840, 174, C.white, { align: 'center', bold: false, letterSpacing: p.title.length <= 3 ? 28 : 10 }),
      text('英文站名', p.english, 60, 278, 840, 64, C.white, { align: 'center', font: 'Myriad Pro', bold: true }),
    ],
  },
  // 2. 站台方向吊牌
  {
    id: 'mtr-platform', name: '站台方向吊牌', category: '站名与月台', standard: 'mtr', size: [960, 260], board: board(C.navy),
    fields: [...names('往 中環', 'To Central'), choice('line', '线路', '港島綫', Object.keys(mtrColors)), direction('left')],
    layout: (p) => [
      shape('线路色条', 0, 0, 960, 16, mtrColors[p.line] ?? C.navy),
      arrow('方向', 'mtr', p.direction, 48, 68, 128),
      shape('线路节点', 216, 98, 42, 42, mtrColors[p.line] ?? C.blue, { kind: 'ellipse', stroke: C.white, strokeWidth: 6 }),
      text('列车开往', p.title, 294, 54, 610, 76, C.white, { secondary: p.english }),
    ],
  },
  // 3. 大堂出入口指示牌
  {
    id: 'mtr-exit', name: '大堂出入口指示牌', category: '出入口与设施', standard: 'mtr', size: [960, 260], board: board(C.navy),
    fields: [...names('何文田邨/愛民邨/朗賢峯', 'Ho Man Tin Estate/Oi Man Estate/ONMANTIN'), field('exit', '出口编号', 'A'), direction()],
    layout: (p) => [
      badge('出口', 'mtr-exit', p.exit, 44, 64, 138, 132, C.yellow, C.black),
      text('出口目的地', p.title, 218, 62, 500, 58, C.white, { secondary: p.english }),
      icon('wheelchair', 686, 152, 54, C.white, '无障碍'),
      arrow('方向', 'mtr', p.direction, 790, 66, 128),
    ],
  },
  // 4. 港铁月台大号圆形月台牌
  {
    id: 'mtr-platform-number', name: '月台大号圆形编号牌', category: '站名与月台', standard: 'mtr', size: [860, 300], board: board(C.navy),
    fields: [
      field('platform', '月台编号', '1'), ...names('往 柴灣', 'To Chai Wan'),
      choice('line', '线路', '港島綫', Object.keys(mtrColors)),
    ],
    layout: (p) => {
      const col = mtrColors[p.line] ?? C.blue
      return [
        shape('底部线路带', 0, 280, 860, 20, col),
        badge('月台圆号', 'mtr-platform-circle', p.platform, 48, 52, 184, 184, col, C.white, undefined, C.white),
        text('方向', p.title, 272, 68, 540, 82, C.white, { secondary: p.english }),
      ]
    },
  },
  // 5. 港铁月台多站路线进度条
  {
    id: 'mtr-route-strip', name: '月台站点路线图', category: '站名与月台', standard: 'mtr', size: [1040, 300], board: board(C.white),
    fields: [
      choice('line', '线路', '港島綫', Object.keys(mtrColors)),
      field('s1', '站 1', '堅尼地城'), field('s2', '站 2 (当前)', '中環'), field('s3', '站 3', '金鐘'),
      field('s4', '站 4', '銅鑼灣'),
    ],
    layout: (p) => {
      const col = mtrColors[p.line] ?? C.blue
      const stations = [p.s1, p.s2, p.s3, p.s4]
      return [
        shape('顶部线标', 0, 0, 1040, 14, col),
        text('线路名', p.line, 44, 30, 300, 34, col),
        shape('路线主干', 70, 178, 900, 18, col, { radius: 9 }),
        ...stations.flatMap((name, i) => {
          const cx = 130 + i * 260
          const active = i === 1
          return [
            shape('站点圆 ' + i, cx - (active ? 22 : 15), 187 - (active ? 22 : 15), active ? 44 : 30, active ? 44 : 30,
              active ? C.red : C.white, { kind: 'ellipse', stroke: active ? C.white : col, strokeWidth: 6 }),
            text('站名 ' + i, name, cx - 110, 96, 220, active ? 42 : 34, active ? C.ink : '#454c59', { align: 'center' }),
          ]
        }),
      ]
    },
  },
  // 6. 港铁站内设施与客务中心吊牌
  {
    id: 'mtr-facilities', name: '站内设施与客务中心吊牌', category: '出入口与设施', standard: 'mtr', size: [920, 240], board: board(C.navy),
    fields: [...names('客務中心 · 升降機', 'Customer Service · Lift'), direction('right')],
    layout: (p) => [
      icon('information', 44, 72, 96, C.white, '客务中心', 'square', '#005bac'),
      icon('elevator', 158, 72, 96, C.white, '升降机', 'square', '#005bac'),
      text('设施名', p.title, 284, 58, 460, 58, C.white, { secondary: p.english }),
      arrow('港铁箭头', 'mtr', p.direction, 768, 56, 126),
    ],
  },
  {
    id: 'mtr-interchange-overhead', name: '大堂雙綫分流轉乘吊牌', category: '站名与月台', standard: 'mtr', size: [1100, 330], board: board(C.navy),
    fields: [mtrLine('荃灣綫', 'line1', '第一线路'), mtrLine('港島綫', 'line2', '第二线路'),
      field('platform1', '第一月台', '1'), field('platform2', '第二月台', '3'),
      field('destination1', '第一目的地', '往荃灣'), field('destinationEn1', '第一英文目的地', 'To Tsuen Wan'),
      field('destination2', '第二目的地', '往柴灣'), field('destinationEn2', '第二英文目的地', 'To Chai Wan'),
      direction('left', 'direction1', '第一方向'), direction('right', 'direction2', '第二方向')],
    layout: (p) => [
      tableRule('分隔线', 165, 1100, '#577083'),
      ...[1, 2].flatMap((i) => {
        const y = 34 + (i - 1) * 162
        const line = p[`line${i}`]
        const color = mtrColors[line] ?? C.blue
        const translation = linesBySystem('mtr').find((entry) => entry.cn === line)?.en ?? ''
        return [
          shape(`线路色条 ${i}`, 0, y - 10, 12, 113, color),
          badge(`月台 ${i}`, 'mtr-platform-circle', p[`platform${i}`], 38, y, 96, 96, color, contrastOutline(color), undefined, C.white),
          text(`綫名 ${i}`, line, 163, y + 12, 300, 38, C.white, { secondary: translation }),
          text(`行車方向 ${i}`, p[`destination${i}`], 495, y + 12, 410, 41, C.white, { secondary: p[`destinationEn${i}`] }),
          arrow(`箭頭 ${i}`, 'mtr', p[`direction${i}`], 965, y + 6, 84),
        ]
      }),
    ],
  },
  {
    id: 'mtr-exit-directory', name: '大堂出口地標總覽牌', category: '出入口与设施', standard: 'mtr', size: [770, 450], board: board(C.navy),
    fields: [...names('中環 · 出口指南', 'Central · Exit Directory'),
      ...directoryFields('B1', '德輔道中', 'Des Voeux Road Central', 1), ...directoryFields('D1', '畢打街', 'Pedder Street', 2),
      ...directoryFields('K', '皇后像廣場', 'Statue Square', 3), direction('up')],
    layout: (p) => [
      shape('出口色帶', 0, 0, 770, 12, C.yellow),
      text('目錄標題', p.title, 36, 31, 591, 49, C.white, { secondary: p.english }),
      arrow('出口方向', 'mtr', p.direction, 647, 33, 78, C.yellow),
      ...directoryRows(p, { width: 770, start: 139, ink: C.white, rule: '#557084', system: 'mtr' }),
    ],
  },
  {
    id: 'mtr-first-class', name: '東鐵綫頭等車廂候車區', category: '站名与月台', standard: 'mtr', size: [900, 288], board: board(C.navy),
    fields: [...names('頭等車廂候車區', 'First Class Boarding Area'), mtrLine('東鐵綫'), field('car', '車廂位置', '第 4 卡 · Car 4'), direction('right')],
    layout: (p) => [
      shape('月台色帶', 0, 0, 900, 16, mtrColors[p.line] ?? C.blue),
      icon('mtr-first-class', 42, 55, 124, C.ink, '頭等標誌', 'square', '#ffe477'),
      text('候車區標題', p.title, 194, 58, 500, 56, C.white, { secondary: p.english }),
      text('車廂位置', p.car, 195, 183, 500, 34, '#ffe477'),
      arrow('候車區方向', 'mtr', p.direction, 744, 82, 110),
    ],
  },
  {
    id: 'mtr-airport-express', name: '機場快綫及市區預辦登機', category: '出入口与设施', standard: 'mtr', size: [1060, 320], board: board(C.navy),
    fields: [mtrLine('機場快綫'), ...names('機場快綫', 'Airport Express'),
      field('checkin', '預辦登機', '市區預辦登機'), field('checkinEn', '預辦登機英文', 'In-town Check-in'),
      direction('left'), direction('right', 'checkinDirection', '預辦登機方向')],
    layout: (p) => [
      shape('機場線色帶', 0, 0, 1060, 16, mtrColors[p.line] ?? '#00888a'),
      icon('mtr-airport-express', 41, 44, 102),
      text('機場快綫', p.title, 169, 38, 690, 58, C.white, { secondary: p.english }),
      arrow('機場快綫方向', 'mtr', p.direction, 913, 48, 88),
      tableRule('分隔線', 171, 1060, '#557084'),
      icon('mtr-intown-checkin', 41, 197, 90),
      text('預辦登機', p.checkin, 169, 196, 690, 49, C.white, { secondary: p.checkinEn }),
      arrow('預辦登機方向', 'mtr', p.checkinDirection, 913, 198, 88),
    ],
  },
  {
    id: 'mtr-lift-directory', name: '升降機樓層目錄牌', category: '出入口与设施', standard: 'mtr', size: [650, 512], board: board(C.navy),
    fields: [...names('升降機', 'Lift'),
      ...directoryFields('G', '街道及的士站', 'Street & Taxi Stand', 1, '樓層', '設施'),
      ...directoryFields('L1', '大堂及客務中心', 'Concourse & Customer Service', 2, '樓層', '設施'),
      ...directoryFields('L2', '港島綫月台', 'Island Line Platforms', 3, '樓層', '設施'), direction('up')],
    layout: (p) => [
      shape('升降機頂欄', 0, 0, 650, 149, '#07466a'),
      icon('elevator', 38, 41, 71),
      text('升降機標題', p.title, 138, 31, 345, 54, C.white, { secondary: p.english }),
      arrow('升降機方向', 'mtr', p.direction, 537, 43, 72),
      ...directoryRows(p, { width: 650, start: 173, ink: C.white, rule: '#557084', system: 'mtr', floors: true }),
      icon('wheelchair', 36, 439, 44),
    ],
  },
  {
    id: 'mtr-cross-boundary', name: '羅湖及落馬洲過境口岸指引', category: '出入口与设施', standard: 'mtr', size: [1060, 270], board: board(C.navy),
    fields: [...names('過境口岸', 'Boundary Control Points'), mtrLine('東鐵綫'),
      field('destinations', '口岸名稱', '羅湖 / 落馬洲'), field('destinationsEn', '口岸英文', 'Lo Wu / Lok Ma Chau'), direction('up')],
    layout: (p) => [
      shape('口岸線色', 0, 0, 1060, 16, mtrColors[p.line] ?? '#53b7e8'),
      icon('mtr-boundary', 42, 74, 114),
      text('口岸標題', p.title, 185, 39, 670, 56, C.white, { secondary: p.english }),
      text('口岸目的地', p.destinations, 185, 157, 670, 41, C.white, { secondary: p.destinationsEn }),
      arrow('過境方向', 'mtr', p.direction, 898, 80, 118),
    ],
  },
  {
    id: 'mtr-mosaic-direction', name: '馬賽克站名與月台方向牆牌', category: '站名与月台', standard: 'mtr', size: [920, 420], board: { ...board(mosaicColor('mtr-tst')), mosaic: true },
    fields: [...names('尖沙咀', 'Tsim Sha Tsui'), choice('station', '紙皮石色', 'mtr-tst', mosaicStations.map(({ id }) => id),
      Object.fromEntries(mosaicStations.map(({ id, stationCn }) => [id, stationCn]))), { key: 'mosaic', label: '馬賽克底紋', value: true },
      mtrLine('荃灣綫'), field('platform', '月台號', '2'), field('destination', '月台目的地', '往中環'),
      field('destinationEn', '目的地英文', 'To Central'), direction('right')],
    boardOverrides: (p) => ({ color: mosaicColor(p.station), mosaic: p.mosaic === 'true' }),
    layout: (p) => {
      const ink = contrastOutline(mosaicColor(p.station))
      const line = mtrColors[p.line] ?? C.blue
      return [
        text('中文站名', p.title, 48, 48, 824, 112, ink, { align: 'center', letterSpacing: 14 }),
        text('英文站名', p.english, 48, 181, 824, 44, ink, { align: 'center', font: 'Myriad Pro' }),
        shape('方向深藍底', 0, 270, 920, 150, C.navy),
        shape('月台線色', 0, 270, 920, 9, line),
        badge('圓形月台號', 'mtr-platform-circle', p.platform, 38, 298, 92, 92, line, contrastOutline(line), undefined, C.white),
        text('開往目的地', p.destination, 157, 301, 620, 43, C.white, { secondary: p.destinationEn }),
        arrow('月台方向', 'mtr', p.direction, 795, 301, 83),
      ]
    },
  },
  {
    id: 'mtr-safety-notice', name: '禁止飲食與候車安全告示', category: '站名与月台', standard: 'mtr', size: [810, 400], board: board(C.white),
    fields: [...names('候車安全', 'Platform Safety'), field('food', '飲食提示', '請勿飲食'), field('foodEn', '飲食提示英文', 'No eating or drinking'),
      field('smoking', '吸煙提示', '嚴禁吸煙'), field('smokingEn', '吸煙提示英文', 'No smoking'),
      field('wait', '候車提示', '請在黃線後等候'), field('waitEn', '候車提示英文', 'Wait behind the yellow line')],
    layout: (p) => [
      shape('告示頂欄', 0, 0, 810, 127, C.navy),
      text('告示標題', p.title, 38, 28, 705, 47, C.white, { secondary: p.english }),
      icon('mtr-no-food', 43, 158, 82, C.red),
      text('飲食告示', p.food, 144, 164, 254, 35, C.ink, { secondary: p.foodEn }),
      icon('mtr-no-smoking', 425, 158, 82, C.red),
      text('吸煙告示', p.smoking, 526, 164, 241, 35, C.ink, { secondary: p.smokingEn }),
      shape('候車提示底色', 38, 281, 734, 81, C.yellow, { radius: 5 }),
      text('候車提示', p.wait, 58, 295, 694, 32, C.ink, { secondary: p.waitEn }),
    ],
  },
]

export const jrTemplates: Template[] = [
  {
    id: 'jr-2016-gate-entrance', name: 'JR 東日本 · 4言語改札口入口標', category: '番线与案内', standard: 'jr',
    size: [1100, 200], board: board(C.greenJR, 'single', 0, '#151515'),
    fields: [...names('新宿駅', 'Shinjuku Station'), field('gate', '日本語', '東口'), field('gateEn', 'English', 'East Entrance'),
      field('gateZh', '简体中文', '东入口'), field('gateKo', '한국어', '동쪽 입구')],
    layout: (p) => [
      icon('jr-mark', 23, 0, 202, C.white),
      text('駅名', p.title, 246, 20, 467, 80),
      text('駅名英語', p.english, 246, 108, 467, 53, C.white, { font: 'Arial', bold: false }),
      text('日本語', p.gate, 785, 24, 290, 64),
      text('English', p.gateEn, 785, 96, 290, 31, C.white, { font: 'Arial', bold: false }),
      text('简体中文', p.gateZh, 785, 136, 115, 26, C.white, { font: 'Noto Sans SC', bold: false }),
      text('한국어', p.gateKo, 908, 136, 166, 26, C.white, { font: 'Malgun Gothic', bold: false }),
    ],
  },
  {
    id: 'jr-2016-exit-guide', name: 'JR 東日本 · 4言語出口・のりかえ誘導標', category: '番线与案内', standard: 'jr',
    size: [1000, 242], board: board(C.yellowJR, 'single', 0, '#151515'),
    fields: [...names('西口', 'West Exit'), field('zh', '简体中文', '西出口'), field('ko', '한국어', '서쪽 출구'), direction()],
    layout: (p) => {
      const left = p.direction.includes('left')
      const x = left ? 274 : 70
      return [
        text('日本語', p.title, x, 21, 581, 78, C.black, { align: 'center' }),
        text('English', p.english, x, 108, 581, 45, C.black, { align: 'center', font: 'Arial' }),
        text('简体中文', p.zh, x + 30, 169, 248, 32, C.black, { align: 'center', font: 'Noto Sans SC' }),
        text('한국어', p.ko, x + 303, 169, 248, 32, C.black, { align: 'center', font: 'Malgun Gothic' }),
        arrow('方向', 'jr', p.direction, left ? 52 : 766, 30, 182, C.black),
      ]
    },
  },
  // 1. JR 东日本标准站名标（駅名標）
  {
    id: 'jr-station', name: 'JR 东日本站名标 (駅名標)', category: '站名标', standard: 'jr', size: [960, 480], board: board(C.white),
    fields: [
      ...names('東 京', 'Tōkyō'), field('ruby', '平假名', 'とうきょう'), field('code', '线路代号', 'JY'),
      field('number', '车站编号', '01'), field('threeLetter', '三字母站码', 'TYO'), field('previous', '前一站', '有楽町'), field('previousEn', '前一站罗马音', 'Yūrakuchō'),
      field('next', '后一站', '神田'), field('nextEn', '后一站罗马音', 'Kanda'),
      choice('line', '线路', '山手線', Object.keys(jrColors)), field('translation', '中韩附注', '东京  ·  도쿄'),
    ],
    layout: (p) => [
      { ...badge('站号', 'jr-station-code', p.code, 82, 52, 114, 142, C.white, C.ink, p.number, jrColors[p.line] ?? C.greenJR), threeLetter: p.threeLetter },
      text('站名及发音', p.title, 220, 29, 520, 102, C.ink, { align: 'center', letterSpacing: 9 }),
      text('站名平假名', p.ruby, 220, 145, 520, 33, C.ink, { align: 'center' }),
      text('站名罗马音', p.english, 220, 192, 520, 39, C.ink, { align: 'center', font: 'Arial' }),
      {
        ...bounds('JR 站名色带', 24, 262, 912, 138), type: 'station-strip', variant: 'jr-band',
        previous: p.previous, current: p.title, next: p.next,
        previousEn: p.previousEn, nextEn: p.nextEn,
        lineColor: jrColors[p.line] ?? C.greenJR, accentColor: C.greenJR, color: C.ink, transferColors: [],
      },
      text('其他语言站名', p.translation.split('·')[0]?.trim() ?? '', 722, 58, 205, 29, C.ink, { bold: false, font: 'Noto Sans SC' }),
      text('한국어', p.translation.split('·')[1]?.trim() ?? '', 722, 101, 205, 29, C.ink, { bold: false, font: 'Malgun Gothic' }),
    ],
  },
  // 2. JR 柱式竖版站名牌（たて型駅名標）
  {
    id: 'jr-pillar', name: 'JR 柱式竖版站名牌', category: '站名标', standard: 'jr', size: [260, 760], board: board(C.white),
    fields: [
      field('ruby', '平假名', 'はままつちょう'), field('title', '汉字站名（无平假名时显示）', '浜松町'),
      field('english', '罗马音', 'Hamamatsuchō'), field('code', '线路代号', 'JK'),
      field('number', '站号', '23'), field('threeLetter', '三字母站码', 'HMC'),
      field('zh', '简体中文', '滨松町'), field('ko', '한국어', '하마마츠초'),
      choice('line', '线路', '京浜東北線', Object.keys(jrColors)),
    ],
    layout: (p) => {
      const col = jrColors[p.line] ?? C.greenJR
      return [
        shape('顶部JR绿条', 0, 0, 260, 2, '#888888'),
        shape('线路色条', 104, 18, 52, 78, col),
        { ...badge('站号框', 'jr-station-code', p.code, 78, 451, 104, 130, C.white, C.ink, p.number, col), threeLetter: p.threeLetter },
        text('平假名', p.ruby, 38, 110, 184, 57, C.ink, { vertical: true }, 322),
        { ...text('竖排站名', p.title, 38, 110, 184, 57, C.ink, { vertical: true }, 322), visible: !p.ruby },
        text('罗马音', p.english, 12, 606, 236, 34, C.ink, { align: 'center', font: 'Arial' }),
        text('简体中文', p.zh, 12, 650, 236, 27, C.ink, { align: 'center', font: 'Noto Sans SC' }),
        text('한국어', p.ko, 12, 685, 236, 27, C.ink, { align: 'center', font: 'Malgun Gothic' }),
        shape('底部色条', 0, 758, 260, 2, '#888888'),
      ]
    },
  },
  // 3. JR 站台番线案内吊牌
  {
    id: 'jr-platform', name: 'JR 站台番线案内吊牌', category: '番线与案内', standard: 'jr', size: [960, 280], board: board(C.darkJR),
    fields: [...names('渋谷・新宿方面', 'for Shibuya & Shinjuku'), field('platform', '番线', '1'),
      choice('line', '线路', '山手線', Object.keys(jrColors)), direction()],
    layout: (p) => [
      badge('番线号', 'platform', p.platform, 0, 0, 188, 280, jrColors[p.line] ?? C.greenJR, C.black),
      shape('线路色条', 188, 0, 772, 14, jrColors[p.line] ?? C.greenJR),
      text('行车方向', p.title, 226, 52, 536, 56, C.white, { secondary: p.english }),
      text('线路名称', p.line, 228, 200, 400, 30, '#d0d4dc'),
      arrow('方向', 'jr', p.direction, 784, 76, 128),
    ],
  },
  // 4. JR 黄色出口案内牌
  {
    id: 'jr-exit', name: 'JR 黄色出口案内牌', category: '番线与案内', standard: 'jr', size: [960, 230], board: board(C.yellowJR),
    fields: [...names('南口', 'South Exit'), direction()],
    layout: (p) => [
      text('出口名称', p.title, 46, 36, 580, 78, C.ink, { secondary: p.english }),
      icon('elevator', 626, 86, 58, C.ink, '直梯'),
      icon('wheelchair', 702, 86, 58, C.ink, '无障碍'),
      arrow('方向', 'jr', p.direction, 804, 58, 114, C.ink),
    ],
  },
  // 5. JR 综合改札口 / 乘换案内吊牌
  {
    id: 'jr-transfer-gate', name: 'JR 综合改札 / 乘换案内', category: '番线与案内', standard: 'jr', size: [1040, 300], board: board(C.darkJR),
    fields: [
      field('code1', '线路1代号', 'JY'), field('line1', '线路1名称', '山手線'), field('p1', '番线1', '1・2'),
      field('code2', '线路2代号', 'JC'), field('line2', '线路2名称', '中央線'), field('p2', '番线2', '3・4'),
      direction('right'),
    ],
    layout: (p) => [
      shape('顶部绿饰条', 0, 0, 1040, 10, C.greenJR),
      badge('站号1', 'jr-station-code', p.code1, 40, 38, 84, 96, C.white, C.ink, p.p1, '#9acd32'),
      text('线路1', p.line1, 146, 52, 460, 56, C.white),
      shape('中分隔线', 40, 152, 780, 2, '#3c404b'),
      badge('站号2', 'jr-station-code', p.code2, 40, 174, 84, 96, C.white, C.ink, p.p2, '#f15a22'),
      text('线路2', p.line2, 146, 188, 460, 56, C.white),
      icon('escalator-up', 694, 102, 76, C.white, '扶梯'),
      arrow('方向箭头', 'jr', p.direction, 862, 80, 134),
    ],
  },
  // 6. JR 新干线 / 特急乘车口案内牌
  {
    id: 'jr-shinkansen', name: 'JR 新干线 / 特急乘车口', category: '番线与案内', standard: 'jr', size: [960, 280], board: board('#005bac'),
    fields: [
      ...names('東北・北海道新幹線', 'Tōhoku · Hokkaidō Shinkansen'),
      field('cars', '车厢范围', '1 – 10 号車'), direction('up'),
    ],
    layout: (p) => [
      shape('顶部新干线绿带', 0, 0, 960, 16, C.greenJR),
      icon('high-speed-rail', 42, 76, 128, C.white, '新干线图标'),
      text('新干线名', p.title, 198, 52, 560, 56, C.white, { secondary: p.english }),
      text('车厢号', p.cars, 198, 194, 420, 42, C.yellowJR),
      arrow('方向', 'jr', p.direction, 792, 76, 126),
    ],
  },
  {
    id: 'jr-station-multi', name: '首都圏多路線駅名標', category: '站名标', standard: 'jr', size: [1040, 480], board: board(C.white),
    fields: [...names('東 京', 'Tōkyō'), field('ruby', '平假名', 'とうきょう'), field('zones', '都区市内标记', '山 区'),
      jrLine('code1', '第一线路', 'JY'), field('number1', '第一站号', '01'), jrLine('code2', '第二线路', 'JC'), field('number2', '第二站号', '01'),
      field('previous', '前一站', '有楽町'), field('previousEn', '前一站罗马音', 'Yūrakuchō'),
      field('next', '后一站', '神田'), field('nextEn', '后一站罗马音', 'Kanda'), direction('right')],
    layout: (p) => [
      badge('第一站号', 'jr-station-code', p.code1, 48, 66, 114, 132, C.white, C.ink, p.number1, jrLineColors[p.code1]),
      badge('第二站号', 'jr-station-code', p.code2, 878, 66, 114, 132, C.white, C.ink, p.number2, jrLineColors[p.code2]),
      text('站名', p.title, 188, 35, 664, 104, C.ink, { align: 'center', ruby: p.ruby, secondary: p.english }),
      ...parseLines(p.zones, 4).flatMap((mark, i) => {
        const x = 48 + i * 42
        return [shape(`市内标记框 ${i}`, x, 222, 33, 33, mark === '山' ? C.ink : C.white, { stroke: C.ink, strokeWidth: 2 }),
          text(`市内标记 ${i}`, mark, x + 2, 225, 29, 22, mark === '山' ? C.white : C.ink, { align: 'center' })]
      }),
      shape('JR 横贯色带', 0, 284, 1040, 63, C.greenJR),
      shape('第一线路色块', 470, 284, 100, 31.5, jrLineColors[p.code1] ?? C.greenJR),
      shape('第二线路色块', 470, 315.5, 100, 31.5, jrLineColors[p.code2] ?? C.greenJR),
      arrow('上行方向', 'jr', 'left', 36, 289, 52),
      arrow('下行方向', 'jr', p.direction, 952, 289, 52),
      text('上一站', p.previous, 54, 372, 407, 37, C.ink, { secondary: p.previousEn }),
      text('下一站', p.next, 579, 372, 407, 37, C.ink, { secondary: p.nextEn, align: 'right' }),
    ],
  },
  {
    id: 'jr-boarding-pos', name: '番線乘車位置與指定車廂', category: '番线与案内', standard: 'jr', size: [1040, 310], board: board(C.darkJR),
    fields: [...names('乗車位置', 'Boarding Position'), jrLine('line', '线路', 'JO'), field('cars', '乘车位置', '1–10 号車'),
      field('green', '绿色车厢', 'グリーン車'), field('women', '女性专用车厢', '女性専用車'), direction('up')],
    layout: (p) => [
      shape('线路色条', 0, 0, 1040, 15, jrLineColors[p.line] ?? C.greenJR),
      shape('乘車位置三角', 43, 69, 86, 76, C.yellowJR, { kind: 'triangle' }),
      text('车厢编号范围', p.cars, 155, 60, 460, 64, C.white),
      text('乘车位置说明', p.title, 155, 140, 460, 32, C.white, { secondary: p.english }),
      arrow('乘车方向', 'jr', p.direction, 888, 59, 103),
      tableRule('车种分隔', 207, 1040, '#596176'),
      icon('jr-green-car', 42, 227, 56, '#78c37b'),
      text('绿色车厢', p.green, 109, 232, 377, 31, C.white, { secondary: 'Green Car' }),
      icon('jr-women-only', 536, 227, 56, '#f1a4c7'),
      text('女性专用车厢', p.women, 604, 232, 390, 31, C.white, { secondary: 'Women Only' }),
    ],
  },
  {
    id: 'jr-departure-board', name: '番線発車案内', category: '番线与案内', standard: 'jr', size: [1060, 398], board: board(C.darkJR),
    fields: [...names('発車案内', 'Departures'), jrLine('line', '线路', 'JC'), field('platform', '番线', '1'),
      ...['快速', '各駅停車'].flatMap((service, index) => {
        const row = index + 1
        return [choice(`service${row}`, `列车种别 ${row}`, service, Object.keys(jrTrainTypes)),
          field(`time${row}`, `时刻 ${row}`, index ? '12:21' : '12:10'), field(`target${row}`, `行先 ${row}`, index ? '御茶ノ水' : '高尾'),
          field(`targetEn${row}`, `行先英文 ${row}`, index ? 'Ochanomizu' : 'Takao'), field(`formation${row}`, `编成 ${row}`, index ? '10 両' : '12 両')]
      })],
    layout: (p) => {
      const color = jrLineColors[p.line] ?? C.greenJR
      return [
        shape('线路色条', 0, 0, 1060, 12, color),
        badge('番線', 'platform', p.platform, 37, 31, 89, 88, color, contrastOutline(color)),
        text('発車案内タイトル', p.title, 148, 37, 866, 46, C.white, { secondary: p.english }),
        ...([['種別', 44], ['時刻', 260], ['行先', 463], ['編成', 869]] as const).map(([label, x]) => text(label, label, x, 146, 150, 24, '#abb6c8')),
        ...[1, 2].flatMap((i) => {
          const y = 182 + (i - 1) * 96
          const color = jrServiceColors[p[`service${i}`]] ?? C.greenJR
          return [tableRule(`时刻分隔 ${i}`, y, 1060, '#5b6271'),
            badge(`種別 ${i}`, 'metro-line', p[`service${i}`], 43, y + 17, 177, 58, color, contrastOutline(color)),
            text(`時刻 ${i}`, p[`time${i}`], 263, y + 17, 166, 52, '#ffcb75'),
            text(`行先 ${i}`, p[`target${i}`], 464, y + 15, 370, 38, C.white, { secondary: p[`targetEn${i}`] }),
            text(`編成 ${i}`, p[`formation${i}`], 872, y + 25, 146, 33, C.white)]
        }),
      ]
    },
  },
  {
    id: 'jr-exit-directory', name: '黄色出口案内與地標目錄', category: '番线与案内', standard: 'jr', size: [870, 452], board: board(C.yellowJR),
    fields: [...names('東京駅 · 出口案内', 'Tokyo Station · Exit Directory'),
      ...directoryFields('丸の内', '皇居外苑', 'Imperial Palace Outer Gardens', 1), ...directoryFields('八重洲', '高速バスのりば', 'Expressway Bus Terminal', 2),
      ...directoryFields('日本橋', '日本橋方面', 'For Nihombashi', 3), direction('up')],
    layout: (p) => [
      text('出口案内名', p.title, 36, 33, 674, 51, C.ink, { secondary: p.english }),
      arrow('出口案内方向', 'jr', p.direction, 742, 37, 82, C.ink),
      ...directoryRows(p, { width: 870, start: 139, ink: C.ink, rule: '#7a6917', system: 'jr' }),
    ],
  },
  {
    id: 'jr-facility-gate', name: '改札與站內服務設施吊牌', category: '番线与案内', standard: 'jr', size: [1100, 345], board: board(C.darkJR),
    fields: [...names('中央改札', 'Central Ticket Gate'), field('fare', '精算机名称', '精算機'), field('fareEn', '精算机英文', 'Fare Adjustment'),
      field('office', '售票窗口名称', 'みどりの窓口'), field('officeEn', '售票窗口英文', 'Ticket Office'),
      field('lockers', '储物柜名称', 'コインロッカー'), field('lockersEn', '储物柜英文', 'Coin Lockers'), direction('right')],
    layout: (p) => [
      shape('顶部绿带', 0, 0, 1100, 13, C.greenJR),
      icon('jr-ticket-gate', 44, 38, 100),
      text('改札名称', p.title, 170, 39, 710, 57, C.white, { secondary: p.english }),
      arrow('改札方向', 'jr', p.direction, 954, 45, 100),
      tableRule('设施区分隔', 168, 1100, '#555c68'),
      ...[['fare', 'jr-fare-adjustment'], ['office', 'jr-midori-madoguchi'], ['lockers', 'jr-coin-locker']].flatMap(([key, id], i) => {
        const x = 45 + i * 344
        return [icon(id, x, 210, 70), text(`设施标注 ${i + 1}`, p[key], x + 86, 215, 245, 31, C.white, { secondary: p[`${key}En`] })]
      }),
    ],
  },
  {
    id: 'jr-pillar-transfer', name: '柱式番線與乗換案内', category: '番线与案内', standard: 'jr', size: [360, 850], board: board(C.darkJR),
    fields: [field('platform', '番线', '2'), ...names('中央線快速', 'Chūō Line Rapid'), jrLine('line', '线路', 'JC'),
      jrLine('transfer', '换乘线路', 'JY'), field('transferNum', '换乘站号', '01'),
      field('exit', '出口名称', '丸の内中央口'), field('exitEn', '出口英文', 'Marunouchi Central Exit'),
      direction('up'), direction('left', 'exitDirection', '出口方向')],
    layout: (p) => {
      const color = jrLineColors[p.line] ?? C.greenJR
      return [
        badge('番線号', 'platform', p.platform, 0, 0, 360, 201, color, contrastOutline(color)),
        text('线路名', p.title, 21, 214, 318, 43, C.white, { align: 'center', secondary: p.english }),
        tableRule('换乘区分隔', 314, 360, '#555c68'),
        text('乘換案内', '乗換', 43, 342, 272, 36, C.white, { secondary: 'Transfer' }),
        badge('换乘线路号', 'jr-station-code', p.transfer, 45, 429, 100, 110, C.white, C.ink, p.transferNum, jrLineColors[p.transfer]),
        arrow('乘換方向', 'jr', p.direction, 199, 443, 85),
        shape('JR 出口黄底', 0, 602, 360, 248, C.yellowJR),
        text('出口名', p.exit, 23, 639, 314, 39, C.ink, { align: 'center', secondary: p.exitEn }),
        arrow('出口方向', 'jr', p.exitDirection, 139, 733, 82, C.ink),
      ]
    },
  },
]

export const minecraftTemplates: Template[] = (() => {
  const list: Template[] = []
  for (const side of ['left', 'none', 'right'] as const) {
    for (const twoLines of [false, true]) {
      const label = { left: '左箭头', none: '', right: '右箭头' }[side]
      list.push({
        id: 'mc-' + side + '-' + (twoLines ? 'two' : 'one'),
        name: (label ? label + ' · ' : '') + (twoLines ? '双行像素告示牌' : '单行像素告示牌'),
        category: '迷上城建木牌',
        standard: 'minecraft', size: [384, 128],
        board: { ...board('#514332'), texture: 'pale_planks', textureOpacity: .56 },
        fields: twoLines ? names('欢迎来到世界', 'Welcome to the world') : [field('title', '告示文字', '欢迎来到世界')],
        layout: (p) => [
          text('告示文字', p.title, side === 'left' ? 75 : 11, twoLines ? 28 : 42, side === 'none' ? 362 : 298, 33, C.white,
            { align: 'center', outline: 'auto', secondary: p.english }),
          ...(side === 'none' ? [] : [{
            ...bounds('像素箭头', side === 'left' ? 12 : 322, 40, 48, 48), type: 'mc-pattern' as const,
            pattern: 'arrow-' + side, color: C.white, outline: 'auto',
          }]),
        ],
      })
    }
  }
  // 7. MC 城建像素高速/街道路牌 (3x1 blocks)
  list.push({
    id: 'mc-road-sign', name: 'MC 像素道路指路牌 (3×1)', category: '城建像素导视', standard: 'minecraft', size: [384, 128],
    board: board(C.blue, 'single', 0),
    fields: [...names('主城中央大道', 'Central Ave'), field('route', '编号', 'G2'), direction('right')],
    layout: (p) => [
      badge('编号', 'gb-expressway', p.route, 14, 18, 66, 92, C.green, C.white, '高速', C.red),
      text('路名', p.title, 94, 24, 210, 34, C.white, { secondary: p.english }),
      arrow('像素箭头', 'minecraft', p.direction, 314, 34, 56, C.white),
    ],
  })
  // 8. MC 轨道交通像素站牌 (4x1 blocks)
  list.push({
    id: 'mc-metro-sign', name: 'MC 轨道交通像素站牌 (4×1)', category: '城建像素导视', standard: 'minecraft', size: [512, 128],
    board: board(C.gray),
    fields: [...names('主城广场站', 'Spawn Square'), choice('line', '线路', '2', Object.keys(shanghaiColors)), direction('left')],
    layout: (p) => [
      shape('线路色带', 0, 0, 512, 12, shanghaiColors[p.line] ?? C.blue),
      arrow('像素箭头', 'minecraft', p.direction, 18, 36, 56, C.white),
      shanghaiLineBadge('线路', p.line, 92, 32, false),
      text('站名', p.title, 184, 28, 310, 40, C.white, { secondary: p.english }),
    ],
  })
  return list
})()
