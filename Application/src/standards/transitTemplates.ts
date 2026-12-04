import {
  C, arrow, badge, board, bounds, choice, direction, field, icon, jrColors, mtrColors, names,
  parseLines, shape, shanghaiColors, shanghaiLineBadge, text, type Template,
} from './helpers'

export const shanghaiTemplates: Template[] = [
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
]

export const mtrTemplates: Template[] = [
  // 1. 经典马赛克站名牌
  {
    id: 'mtr-mosaic', name: '经典马赛克站名牌', category: '站名与月台', standard: 'mtr', size: [960, 420], board: { ...board('#0071ce'), mosaic: true },
    fields: [...names('中環', 'Central'), choice('line', '线路', '港島綫', Object.keys(mtrColors)), { key: 'mosaic', label: '马赛克瓷砖', value: true }],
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
    fields: [...names('德輔道中', 'Des Voeux Road Central'), field('exit', '出口编号', 'B1'), direction()],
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
]

export const jrTemplates: Template[] = [
  // 1. JR 东日本标准站名标（駅名標）
  {
    id: 'jr-station', name: 'JR 东日本站名标 (駅名標)', category: '站名标', standard: 'jr', size: [960, 480], board: board(C.white),
    fields: [
      ...names('東 京', 'Tōkyō'), field('ruby', '平假名', 'とうきょう'), field('code', '线路代号', 'JY'),
      field('number', '车站编号', '01'), field('previous', '前一站', '有楽町'), field('previousEn', '前一站罗马音', 'Yūrakuchō'),
      field('next', '后一站', '神田'), field('nextEn', '后一站罗马音', 'Kanda'),
      choice('line', '线路', '山手線', Object.keys(jrColors)), field('translation', '中韩附注', '东京  ·  도쿄'),
    ],
    layout: (p) => [
      badge('站号', 'jr-station-code', p.code, 48, 66, 114, 132, C.white, C.ink, p.number, jrColors[p.line] ?? C.greenJR),
      text('站名及发音', p.title, 184, 24, 680, 108, C.ink, { align: 'center', ruby: p.ruby, secondary: p.english, letterSpacing: 12 }),
      {
        ...bounds('JR 站名色带', 24, 262, 912, 138), type: 'station-strip', variant: 'jr-band',
        previous: p.previous, current: p.title, next: p.next,
        previousEn: p.previousEn, nextEn: p.nextEn,
        lineColor: jrColors[p.line] ?? C.greenJR, accentColor: C.greenJR, color: C.ink, transferColors: [],
      },
      text('其他语言站名', p.translation, 160, 422, 640, 28, '#4a5262', { align: 'center', bold: false }),
    ],
  },
  // 2. JR 柱式竖版站名牌（たて型駅名標）
  {
    id: 'jr-pillar', name: 'JR 柱式竖版站名牌', category: '站名标', standard: 'jr', size: [260, 760], board: board(C.white),
    fields: [
      field('ruby', '平假名', 'しんじゅく'), field('title', '竖排汉字站名', '新宿'),
      field('english', '罗马音', 'Shinjuku'), field('code', '线路代号', 'JY'),
      field('number', '站号', '17'), choice('line', '线路', '山手線', Object.keys(jrColors)),
    ],
    layout: (p) => {
      const col = jrColors[p.line] ?? C.greenJR
      return [
        shape('顶部JR绿条', 0, 0, 260, 22, C.greenJR),
        shape('线路色条', 0, 22, 260, 18, col),
        badge('站号框', 'jr-station-code', p.code, 74, 62, 112, 126, C.white, C.ink, p.number, col),
        text('平假名', p.ruby, 20, 212, 220, 26, C.ink, { align: 'center' }),
        text('竖排站名', p.title, 40, 264, 180, 118, C.ink, { vertical: true }, 360),
        text('罗马音', p.english, 16, 650, 228, 34, C.ink, { align: 'center' }),
        shape('底部色条', 0, 738, 260, 22, col),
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
