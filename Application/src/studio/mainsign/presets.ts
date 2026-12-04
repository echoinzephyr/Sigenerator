import { findLine, type StationPresetRecord } from '../data/stationDatabase'
import type { Direction } from '../../types/document'
import {
  block, createMainSign, group, jrTrainTypes, uid,
  type BoardSizePreset, type MainSignBlock, type MainSignDoc, type MainSignGroup, type SignThemeMode, type TransitSystem,
} from '../types/studio'

export interface MainSignPreset {
  id: string
  name: string
  system: TransitSystem
  category: string
  sizePreset: BoardSizePreset
  themeMode: SignThemeMode
  topRibbonColor?: string
  buildGroups: () => MainSignGroup[]
}

const label = (cn: string, en: string) => block({ type: 'text', layout: '1cn-1en', cn, en, align: 'left' })
const facility = (symbolId: string) => block({ type: 'facility', symbolId, frame: 'none' })
const way = (system: TransitSystem, dir: Direction) => block({ type: 'arrow', system, dir })
const walk = (minutes: string, distance: string) => block({ type: 'transfer-walk', minutes, distance })
const service = (type: keyof typeof jrTrainTypes) => block({ type: 'jr-train-type', service: type })
const platform = (code: string, line: string) => block({ type: 'mtr-platform-circle', code, color: findLine('mtr', line).color })

function lineBadge(system: Exclude<TransitSystem, 'beijing'>, code: string, number = '', threeLetter?: string) {
  const { cn, en, color, darkText } = findLine(system, code)
  const variant = system === 'shanghai' ? 'sh-db-line' : system === 'mtr' ? 'mtr-pill' : 'jr-code'
  return block({ type: 'line-badge', system, variant, code, cn: system === 'jr' ? number : cn, en, color, ...(threeLetter && { threeLetter }), textMode: darkText ? 'dark' : 'auto' })
}

function twoRows(topItems: MainSignBlock[], bottomItems: MainSignBlock[]) {
  return block({ type: 'vertical-split', ratio: 'equal', topAlign: 'left', bottomAlign: 'left', topItems, bottomItems })
}

export const mainSignPresets: MainSignPreset[] = [
  // ══════════════ 上海地铁 ══════════════
  {
    id: 'ms-sh-rmgc-10x', name: '人民广场 · 换乘与出站导向 (10倍)', system: 'shanghai', category: '单层综合导向',
    sizePreset: '1x10', themeMode: 'dark-gray', topRibbonColor: '#97d700',
    buildGroups: () => [
      group([
        block({ type: 'arrow', system: 'shanghai', dir: 'left' }),
        block({ type: 'line-badge', system: 'shanghai', variant: 'sh-db-line', code: '1,8', cn: '', en: '', color: '#e4002b' }),
        block({ type: 'text', layout: '1cn-1en', cn: '换乘', en: 'Transfer', align: 'left' }),
      ], 'left'),
      group([
        block({ type: 'facility', symbolId: 'elevator', frame: 'none' }),
        block({ type: 'facility', symbolId: 'wheelchair', frame: 'none' }),
        block({ type: 'facility', symbolId: 'restroom', frame: 'none' }),
        block({ type: 'divider', style: 'line' }),
        block({ type: 'exit-badge', style: 'sh-db-exit', code: '1,3-5' }),
        block({ type: 'divider', style: 'line' }),
        block({ type: 'text', layout: '2cn-2en', cn: '南京西路', cn2: '西藏中路', en: 'West Nanjing Road', en2: 'Middle Xizang Road', align: 'left' }),
        block({ type: 'arrow', system: 'shanghai', dir: 'right' }),
      ], 'right'),
    ],
  },
  {
    id: 'ms-sh-ljz-8x', name: '陆家嘴 · 双线换乘通道 (8倍)', system: 'shanghai', category: '单层综合导向',
    sizePreset: '1x8', themeMode: 'dark-gray', topRibbonColor: '#626034',
    buildGroups: () => [
      group([
        block({ type: 'arrow', system: 'shanghai', dir: 'up' }),
        block({ type: 'line-badge', system: 'shanghai', variant: 'sh-db-line', code: '2,14', cn: '', en: '', color: '#97d700' }),
        block({ type: 'text', layout: '1cn-1en', cn: '换乘通道', en: 'Transfer Passage', align: 'left' }),
      ], 'left'),
      group([
        block({ type: 'facility', symbolId: 'transfer', frame: 'none' }),
        block({ type: 'facility', symbolId: 'escalator-up', frame: 'none' }),
      ], 'right'),
    ],
  },
  {
    id: 'ms-sh-hq-2x8', name: '虹桥枢纽 · 双层综合导向 (双层8倍)', system: 'shanghai', category: '双层综合导向',
    sizePreset: '2x8', themeMode: 'dark-gray', topRibbonColor: '#727171',
    buildGroups: () => [
      group([
        block({ type: 'arrow', system: 'shanghai', dir: 'up' }),
        block({
          type: 'vertical-split', ratio: 'equal', topAlign: 'left', bottomAlign: 'left',
          topItems: [
            block({ type: 'line-badge', system: 'shanghai', variant: 'sh-db-line', code: '2,10', cn: '', en: '', color: '#97d700' }),
            block({ type: 'text', layout: '1cn-1en', cn: '地铁乘车', en: 'Metro', align: 'left' }),
          ],
          bottomItems: [
            block({ type: 'facility', symbolId: 'high-speed-rail', frame: 'square' }),
            block({ type: 'facility', symbolId: 'departures', frame: 'square' }),
            block({ type: 'text', layout: '1cn-1en', cn: '铁路出发 · 2号航站楼', en: 'Railway · Terminal 2', align: 'left' }),
          ],
        }),
      ], 'left'),
    ],
  },
  {
    id: 'ms-sh-exit-6x', name: '上海地铁 · 出口导向牌 (6倍)', system: 'shanghai', category: '出入口导向',
    sizePreset: '1x6', themeMode: 'dark-gray', topRibbonColor: '#ffd100',
    buildGroups: () => [
      group([
        block({ type: 'exit-badge', style: 'sh-db-exit', code: '6' }),
        block({ type: 'divider', style: 'line' }),
        block({ type: 'text', layout: '2cn-2en', cn: '人民大道', cn2: '黄陂北路', en: 'People’s Avenue', en2: 'North Huangpi Road', align: 'left' }),
        block({ type: 'facility', symbolId: 'elevator', frame: 'none' }),
        block({ type: 'arrow', system: 'shanghai', dir: 'right' }),
      ], 'right'),
    ],
  },

  // ══════════════ 港铁 MTR ══════════════
  {
    id: 'ms-mtr-cen-10x', name: '中環 · 港島綫/荃灣綫月台吊牌 (10倍)', system: 'mtr', category: '月台与大堂导向',
    sizePreset: '1x10', themeMode: 'dark-blue', topRibbonColor: '#0071ce',
    buildGroups: () => [
      group([
        block({ type: 'arrow', system: 'mtr', dir: 'left' }),
        block({ type: 'line-badge', system: 'mtr', variant: 'mtr-pill', code: 'ISL', cn: '港島綫', en: 'Island Line', color: '#0071ce' }),
        block({ type: 'text', layout: '1cn-1en', cn: '往 柴灣', en: 'To Chai Wan', align: 'left' }),
      ], 'left'),
      group([
        block({ type: 'divider', style: 'line' }),
        block({ type: 'line-badge', system: 'mtr', variant: 'mtr-pill', code: 'TWL', cn: '荃灣綫', en: 'Tsuen Wan Line', color: '#e2231a' }),
        block({ type: 'text', layout: '1cn-1en', cn: '往 荃灣', en: 'To Tsuen Wan', align: 'right' }),
        block({ type: 'arrow', system: 'mtr', dir: 'right' }),
      ], 'right'),
    ],
  },
  {
    id: 'ms-mtr-exit-8x', name: '何文田 · A 出口地標燈箱 (8倍)', system: 'mtr', category: '出入口导向',
    sizePreset: '1x8', themeMode: 'dark-blue', topRibbonColor: '#00888a',
    buildGroups: () => [
      group([
        block({ type: 'exit-badge', style: 'mtr-yellow', code: 'A' }),
        block({ type: 'text', layout: '1cn-1en', cn: '何文田邨/愛民邨/朗賢峯', en: 'Ho Man Tin Estate/Oi Man Estate/ONMANTIN', align: 'left' }),
      ], 'left'),
      group([
        facility('mtr-accessible-toilet'),
        block({ type: 'arrow', system: 'mtr', dir: 'right' }),
      ], 'right'),
    ],
  },
  {
    id: 'ms-mtr-hom-split', name: '何文田 · A3 / A4 分流出口燈箱', system: 'mtr', category: '出入口导向',
    sizePreset: '1x10', themeMode: 'dark-blue',
    buildGroups: () => [
      group([way('mtr', 'left'), block({ type: 'exit-badge', style: 'mtr-yellow', code: 'A3' }),
        label('何文田邨/愛民邨', 'Ho Man Tin Estate/Oi Man Estate')]),
      group([block({ type: 'exit-badge', style: 'mtr-yellow', code: 'A4' }), label('朗賢峯', 'ONMANTIN'), way('mtr', 'right')], 'right'),
    ],
  },
  {
    id: 'ms-mtr-adm-2x8', name: '金鐘 · 四綫超級轉車站雙層牌 (双层8倍)', system: 'mtr', category: '双层综合导向',
    sizePreset: '2x8', themeMode: 'dark-blue', topRibbonColor: '#53b7e8',
    buildGroups: () => [
      group([
        block({ type: 'arrow', system: 'mtr', dir: 'up' }),
        block({
          type: 'vertical-split', ratio: 'equal', topAlign: 'left', bottomAlign: 'left',
          topItems: [
            block({ type: 'line-badge', system: 'mtr', variant: 'mtr-pill', code: 'EAL', cn: '東鐵綫', en: 'East Rail Line', color: '#53b7e8' }),
            block({ type: 'text', layout: '1cn-1en', cn: '往 羅湖 / 落馬洲', en: 'To Lo Wu / Lok Ma Chau', align: 'left' }),
          ],
          bottomItems: [
            block({ type: 'line-badge', system: 'mtr', variant: 'mtr-pill', code: 'SIL', cn: '南港島綫', en: 'South Island Line', color: '#b6bd00' }),
            block({ type: 'text', layout: '1cn-1en', cn: '往 海怡半島', en: 'To South Horizons', align: 'left' }),
          ],
        }),
      ], 'left'),
    ],
  },

  // ══════════════ JR 东日本 ══════════════
  {
    id: 'ms-jr-tyo-10x', name: '東京駅 · 山手線/中央線 改札案内 (10倍)', system: 'jr', category: '番线与改札案内',
    sizePreset: '1x10', themeMode: 'dark-gray', topRibbonColor: '#008c3c',
    buildGroups: () => [
      group([
        lineBadge('jr', 'JY', '01', 'TYO'),
        block({ type: 'text', layout: 'ruby', cn: '山手線', ruby: 'やまのてせん', en: 'Yamanote Line', align: 'left' }),
        block({ type: 'divider', style: 'line' }),
        block({ type: 'line-badge', system: 'jr', variant: 'jr-code', code: 'JC', cn: '01', en: '', color: '#f15a22', threeLetter: 'TYO' }),
        block({ type: 'text', layout: 'ruby', cn: '中央線', ruby: 'ちゅうおうせん', en: 'Chūō Line', align: 'left' }),
      ], 'left'),
      group([
        block({ type: 'facility', symbolId: 'escalator-up', frame: 'none' }),
        block({ type: 'facility', symbolId: 'elevator', frame: 'none' }),
        block({ type: 'arrow', system: 'jr', dir: 'right' }),
      ], 'right'),
    ],
  },
  {
    id: 'ms-jr-exit-8x', name: '新宿駅 · 南口 出口案内 (JR黄底 8倍)', system: 'jr', category: '出入口导向',
    sizePreset: '1x8', themeMode: 'jr-yellow',
    buildGroups: () => [
      group([
        block({ type: 'arrow', system: 'jr', dir: 'left' }),
        lineBadge('jr', 'JY', '17', 'SJK'),
        twoRows([label('南口', 'South Exit')], [label('南出口', '남쪽 출구')]),
      ], 'left'),
      group([
        block({ type: 'facility', symbolId: 'bus', frame: 'square' }),
        block({ type: 'facility', symbolId: 'taxi', frame: 'square' }),
        block({ type: 'facility', symbolId: 'elevator', frame: 'square' }),
        block({ type: 'facility', symbolId: 'wheelchair', frame: 'square' }),
      ], 'right'),
    ],
  },
  {
    id: 'ms-jr-shinkansen-2x8', name: '東京駅 · 新幹線/在来線 双层案内 (双层8倍)', system: 'jr', category: '双层综合导向',
    sizePreset: '2x8', themeMode: 'dark-gray', topRibbonColor: '#008c3c',
    buildGroups: () => [
      group([
        block({
          type: 'vertical-split', ratio: 'equal', topAlign: 'left', bottomAlign: 'left',
          topItems: [
            block({ type: 'facility', symbolId: 'high-speed-rail', frame: 'color-square', bgColor: '#008c3c' }),
            block({ type: 'text', layout: '1cn-1en', cn: '東北・北海道新幹線', en: 'Tōhoku · Hokkaidō Shinkansen', align: 'left' }),
          ],
          bottomItems: [
            block({ type: 'line-badge', system: 'jr', variant: 'jr-code', code: 'JK', cn: '3·6', en: '', color: '#00b2e5' }),
            block({ type: 'text', layout: '1cn-1en', cn: '京浜東北線', en: 'Keihin-Tōhoku Line', align: 'left' }),
          ],
        }),
      ], 'left'),
      group([
        block({ type: 'arrow', system: 'jr', dir: 'right' }),
      ], 'right'),
    ],
  },

  // ══════════════ 北京地铁 (1:1 对标 Central Go 经典与启元) ══════════════
  {
    id: 'ms-bj-xzm-10x', name: '西直门 · 经典蓝底出站换乘导向 (10倍)', system: 'beijing', category: '经典蓝底导向',
    sizePreset: '1x10', themeMode: 'dark-blue',
    buildGroups: () => [
      group([
        block({ type: 'arrow', system: 'beijing', dir: 'left' }),
        block({ type: 'line-badge', system: 'beijing', variant: 'bj-classic', code: '4', cn: '4号线大兴线', en: 'Line 4', color: '#008c95' }),
        block({ type: 'line-badge', system: 'beijing', variant: 'bj-classic', code: '13', cn: '13号线', en: 'Line 13', color: '#f4da40' }),
        block({ type: 'text', layout: '1cn-1en', cn: '换乘', en: 'Transfer', align: 'left' }),
      ], 'left'),
      group([
        block({ type: 'facility', symbolId: 'restroom', frame: 'square' }),
        block({ type: 'facility', symbolId: 'elevator', frame: 'square' }),
        block({ type: 'divider', style: 'line' }),
        block({ type: 'exit-badge', style: 'bj-box', code: 'A' }),
        block({ type: 'exit-badge', style: 'bj-long', code: '出口', sub: 'Exit' }),
        block({ type: 'arrow', system: 'beijing', dir: 'right' }),
      ], 'right'),
    ],
  },
  {
    id: 'ms-bj-qiyuan-10x', name: '北京地铁 · 启元灰底色带导向 (10倍)', system: 'beijing', category: '新版启元色带',
    sizePreset: '1x10', themeMode: 'dark-gray', topRibbonColor: '#0049a5',
    buildGroups: () => [
      group([
        block({ type: 'arrow', system: 'beijing', dir: 'up' }),
        block({ type: 'line-badge', system: 'beijing', variant: 'bj-ribbon', code: '大兴机场线', cn: '大兴机场线', en: 'Daxing Airport Express', color: '#0049a5' }),
        block({ type: 'facility', symbolId: 'departures', frame: 'none' }),
      ], 'left'),
      group([
        block({ type: 'ribbon-tag', label: '出站', en: 'Exit', color: '#ffd100', textMode: 'dark' }),
        block({ type: 'exit-badge', style: 'bj-box', code: 'B' }),
        block({ type: 'arrow', system: 'beijing', dir: 'right' }),
      ], 'right'),
    ],
  },
  {
    id: 'ms-sh-longyang-maglev', name: '龙阳路 · 磁浮换乘枢纽', system: 'shanghai', category: '机场与铁路',
    sizePreset: '1x10', themeMode: 'dark-gray', topRibbonColor: '#00687f',
    buildGroups: () => [group([way('shanghai', 'left'), facility('sh-maglev'), lineBadge('shanghai', '磁浮'), label('往浦东机场', 'To Pudong Airport'), walk('3', '180')]),
      group([lineBadge('shanghai', '16'), lineBadge('shanghai', '18'), way('shanghai', 'right')], 'right')],
  },
  {
    id: 'ms-sh-xujiahui-split', name: '徐家汇 · 双层换乘', system: 'shanghai', category: '双层综合导向',
    sizePreset: '2x10', themeMode: 'dark-gray', topRibbonColor: '#e4002b',
    buildGroups: () => [group([twoRows(
      [way('shanghai', 'up-left'), lineBadge('shanghai', '1'), label('1号线站台', 'Line 1 Platforms')],
      [way('shanghai', 'down-right'), lineBadge('shanghai', '9'), lineBadge('shanghai', '11'), label('换乘通道', 'Transfer Passage')],
    )], 'center')],
  },
  {
    id: 'ms-sh-jingan-white', name: '静安寺 · 白底综合导向', system: 'shanghai', category: '单层综合导向',
    sizePreset: '1x10', themeMode: 'light-gray', topRibbonColor: '#97d700',
    buildGroups: () => [group([way('shanghai', 'left'), lineBadge('shanghai', '7'), lineBadge('shanghai', '14'), label('换乘', 'Transfer')]),
      group([block({ type: 'exit-badge', style: 'sh-db-exit', code: '1' }), label('静安寺', 'Jing’an Temple'), facility('sh-bus-hub'), way('shanghai', 'right')], 'right')],
  },
  {
    id: 'ms-sh-south-railway', name: '上海南站 · 铁路换乘', system: 'shanghai', category: '机场与铁路',
    sizePreset: '1x8', themeMode: 'dark-gray', topRibbonColor: '#727171',
    buildGroups: () => [group([way('shanghai', 'up'), facility('sh-suburban-rail'), lineBadge('shanghai', '金山'), facility('sh-out-transfer'), walk('5', '350')], 'center')],
  },
  {
    id: 'ms-sh-pudong-airport', name: '浦东1号2号航站楼 · 市域机场线', system: 'shanghai', category: '机场与铁路',
    sizePreset: '1x10', themeMode: 'dark-gray',
    buildGroups: () => [group([way('shanghai', 'left'), lineBadge('shanghai', '市域机场'), label('往虹桥2号航站楼', 'To Hongqiao Airport T2')]),
      group([facility('sh-ticket-machine'), facility('sh-service-center'), way('shanghai', 'right')], 'right')],
  },
  {
    id: 'ms-mtr-admiralty-platforms', name: '金鐘 · 四綫月台分流', system: 'mtr', category: '双层综合导向',
    sizePreset: '2x10', themeMode: 'dark-blue', topRibbonColor: '#53b7e8',
    buildGroups: () => [group([twoRows(
      [way('mtr', 'up-left'), platform('1', 'TWL'), lineBadge('mtr', 'TWL'), platform('3', 'ISL'), lineBadge('mtr', 'ISL')],
      [way('mtr', 'down-right'), platform('7', 'EAL'), lineBadge('mtr', 'EAL'), platform('5', 'SIL'), lineBadge('mtr', 'SIL')],
    )], 'center')],
  },
  {
    id: 'ms-mtr-hong-kong-checkin', name: '香港站 · 機場快綫預辦登機', system: 'mtr', category: '機場快綫',
    sizePreset: '1x10', themeMode: 'dark-blue', topRibbonColor: '#00888a',
    buildGroups: () => [group([way('mtr', 'left'), facility('mtr-airport-express'), lineBadge('mtr', 'AEL')]),
      group([facility('mtr-intown-checkin'), label('市區預辦登機', 'In-town Check-in'), way('mtr', 'right')], 'right')],
  },
  {
    id: 'ms-mtr-east-rail-first-class', name: '東鐵綫 · 頭等車廂候車區', system: 'mtr', category: '月台与大堂导向',
    sizePreset: '1x8', themeMode: 'dark-blue', topRibbonColor: '#53b7e8',
    buildGroups: () => [group([platform('1', 'EAL'), facility('mtr-first-class'), label('頭等車廂候車區', 'First Class Boarding Area'), way('mtr', 'right')], 'center')],
  },
  {
    id: 'ms-mtr-lo-wu', name: '羅湖 · 過境口岸導向', system: 'mtr', category: '出入口导向',
    sizePreset: '1x8', themeMode: 'dark-blue', topRibbonColor: '#53b7e8',
    buildGroups: () => [group([way('mtr', 'up'), facility('mtr-boundary'), label('羅湖管制站', 'Lo Wu Control Point'), facility('mtr-accessible-toilet')], 'center')],
  },
  {
    id: 'ms-mtr-tst-interchange', name: '尖沙咀 · 步行轉乘尖東', system: 'mtr', category: '月台与大堂导向',
    sizePreset: '1x10', themeMode: 'dark-blue', topRibbonColor: '#923011',
    buildGroups: () => [group([block({ type: 'exit-badge', style: 'mtr-yellow', code: 'L6' }), lineBadge('mtr', 'TML'),
      label('往尖東站', 'To East Tsim Sha Tsui'), walk('6', '400'), way('mtr', 'right')], 'center')],
  },
  {
    id: 'ms-jr-tokyo-shinkansen-gates', name: '東京駅 · 新幹線乗換改札', system: 'jr', category: '番线与改札案内',
    sizePreset: '1x10', themeMode: 'dark-gray', topRibbonColor: '#008c3c',
    buildGroups: () => [group([way('jr', 'left'), facility('jr-shinkansen'), service('新幹線'), label('東北・上越・北陸', 'Tōhoku · Jōetsu · Hokuriku')]),
      group([facility('jr-ticket-gate'), label('乗換改札', 'Transfer Gates'), way('jr', 'right')], 'right')],
  },
  {
    id: 'ms-jr-shinjuku-busta', name: '新宿駅 · 南口とバスタ新宿', system: 'jr', category: '出入口导向',
    sizePreset: '1x10', themeMode: 'jr-yellow',
    buildGroups: () => [group([way('jr', 'left'), block({ type: 'exit-badge', style: 'jr-yellow', code: '南口' }), label('南口', 'South Exit')]),
      group([facility('jr-bus-terminal'), label('バスタ新宿', 'Shinjuku Expressway Bus Terminal'), way('jr', 'right')], 'right')],
  },
  {
    id: 'ms-jr-akihabara', name: '秋葉原駅 · 三線乗換', system: 'jr', category: '番线与改札案内',
    sizePreset: '1x10', themeMode: 'dark-gray', topRibbonColor: '#ffd400',
    buildGroups: () => [group([way('jr', 'up'), lineBadge('jr', 'JY', '03'), lineBadge('jr', 'JK', '28'), lineBadge('jr', 'JB', '19'),
      service('各駅停車'), label('中央・総武線', 'Chūō-Sōbu Line')], 'center')],
  },
  {
    id: 'ms-jr-narita-express', name: '成田エクスプレス · 空港方面', system: 'jr', category: '机场与铁路',
    sizePreset: '1x10', themeMode: 'dark-gray', topRibbonColor: '#0067c0',
    buildGroups: () => [group([lineBadge('jr', 'JO', '19'), facility('jr-limited-express'), service('特急'),
      label('成田エクスプレス', 'Narita Express'), facility('jr-reserved-machine'), way('jr', 'right')], 'center')],
  },
  {
    id: 'ms-jr-yokohama-transfer', name: '横浜駅 · 湘南新宿ライン乗換', system: 'jr', category: '番线与改札案内',
    sizePreset: '1x10', themeMode: 'dark-gray', topRibbonColor: '#e21f26',
    buildGroups: () => [group([way('jr', 'up-right'), lineBadge('jr', 'JS', '13'), label('新宿・大宮方面', 'for Shinjuku & Ōmiya'), service('快速'), facility('jr-green-car')], 'center')],
  },
]

export function instantiateMainSignPreset(preset: MainSignPreset): MainSignDoc {
  const doc = createMainSign(preset.name, preset.system)
  doc.sizePreset = preset.sizePreset
  doc.themeMode = preset.themeMode
  doc.faces[0] = { id: uid(), label: '画板 1 (正面)', topRibbonColor: preset.topRibbonColor, groups: preset.buildGroups() }
  doc.faces[1] = { id: uid(), label: '画板 2 (背面)', topRibbonColor: preset.topRibbonColor, groups: preset.buildGroups() }
  return doc
}

/** Auto-generate an authentic overhead wayfinding sign directly from a StationDatabase entry */
export function buildMainSignFromStation(station: StationPresetRecord): MainSignDoc {
  const primary = findLine(station.system, station.primaryLineCode)
  const doc = createMainSign(`${station.stationCn} · 导向标志`, station.system)
  doc.sizePreset = '1x10'
  doc.faces[0].topRibbonColor = primary.color

  const variant = station.system === 'shanghai' ? 'sh-db-line'
    : station.system === 'mtr' ? 'mtr-pill'
    : station.system === 'jr' ? 'jr-code' : 'bj-classic'
  const exitStyle = station.system === 'shanghai' ? 'sh-db-exit'
    : station.system === 'mtr' ? 'mtr-yellow'
    : station.system === 'jr' ? 'jr-yellow' : 'bj-box'

  const leftItems = [
    block({ type: 'arrow', system: station.system, dir: 'left' }),
    ...(station.system === 'jr' && station.threeLetterCode
      ? [lineBadge('jr', station.stationCodePrefix ?? primary.code, station.stationCodeNum ?? '01', station.threeLetterCode)]
      : []),
    ...station.transfers.slice(0, 2).map((code) => {
      const line = findLine(station.system, code)
      return block({
        type: 'line-badge', system: station.system, variant,
        code: line.code, cn: station.system === 'jr' ? '1·2' : line.cn, en: line.en, color: line.color,
      })
    }),
    block({
      type: 'text', layout: station.ruby ? 'ruby' : '1cn-1en',
      cn: station.nextCn ? `往 ${station.nextCn}` : station.stationCn,
      ruby: station.ruby,
      en: station.nextEn ? `To ${station.nextEn}` : station.stationEn,
      align: 'left',
    }),
  ]

  const rightItems = [
    block({ type: 'facility', symbolId: 'elevator', frame: 'none' }),
    block({ type: 'facility', symbolId: 'wheelchair', frame: 'none' }),
    block({ type: 'divider', style: 'line' }),
    ...(station.system === 'shanghai'
      ? (station.exits.length ? [block({ type: 'exit-badge', style: exitStyle, code: station.exits.slice(0, 2).join(',') })] : [])
      : [...station.exits.slice(0, 2).map((code) => block({ type: 'exit-badge', style: exitStyle, code })), label('出口', 'Exit')]),
    block({ type: 'arrow', system: station.system, dir: 'right' }),
  ]

  doc.faces[0].groups = [group(leftItems, 'left'), group(rightItems, 'right')]
  doc.faces[1].groups = [group(leftItems.map((i) => ({ ...structuredClone(i), id: uid() })), 'left'), group(rightItems.map((i) => ({ ...structuredClone(i), id: uid() })), 'right')]
  return doc
}
