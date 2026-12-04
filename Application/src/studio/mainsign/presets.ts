import { findLine, type StationPresetRecord } from '../data/stationDatabase'
import {
  block, createMainSign, group, uid,
  type BoardSizePreset, type MainSignDoc, type MainSignGroup, type SignThemeMode, type TransitSystem,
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

export const mainSignPresets: MainSignPreset[] = [
  // ══════════════ 上海地铁 ══════════════
  {
    id: 'ms-sh-rmgc-10x', name: '人民广场 · 换乘与出站导向 (10倍)', system: 'shanghai', category: '单层综合导向',
    sizePreset: '1x10', themeMode: 'dark-gray', topRibbonColor: '#97d700',
    buildGroups: () => [
      group([
        block({ type: 'arrow', system: 'shanghai', dir: 'left' }),
        block({ type: 'line-badge', system: 'shanghai', variant: 'sh-square', code: '1', cn: '1号线', en: 'Line 1', color: '#e4002b' }),
        block({ type: 'line-badge', system: 'shanghai', variant: 'sh-square', code: '8', cn: '8号线', en: 'Line 8', color: '#0094d8' }),
        block({ type: 'text', layout: '1cn-1en', cn: '换乘', en: 'Transfer', align: 'left' }),
      ], 'left'),
      group([
        block({ type: 'facility', symbolId: 'elevator', frame: 'none' }),
        block({ type: 'facility', symbolId: 'wheelchair', frame: 'none' }),
        block({ type: 'facility', symbolId: 'restroom', frame: 'none' }),
        block({ type: 'divider', style: 'line' }),
        block({ type: 'exit-badge', style: 'sh-yellow', code: '1' }),
        block({ type: 'exit-badge', style: 'sh-yellow', code: '2' }),
        block({ type: 'text', layout: '1cn-1en', cn: '出口', en: 'Exit', align: 'right' }),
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
        block({ type: 'line-badge', system: 'shanghai', variant: 'sh-square', code: '2', cn: '2号线', en: 'Line 2', color: '#97d700' }),
        block({ type: 'line-badge', system: 'shanghai', variant: 'sh-square', code: '14', cn: '14号线', en: 'Line 14', color: '#626034' }),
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
    sizePreset: '2x8', themeMode: 'dark-gray', topRibbonColor: '#1d78aa',
    buildGroups: () => [
      group([
        block({ type: 'arrow', system: 'shanghai', dir: 'up' }),
        block({
          type: 'vertical-split', ratio: 'equal', topAlign: 'left', bottomAlign: 'left',
          topItems: [
            block({ type: 'line-badge', system: 'shanghai', variant: 'sh-square', code: '2', cn: '2号线', en: 'Line 2', color: '#97d700' }),
            block({ type: 'line-badge', system: 'shanghai', variant: 'sh-square', code: '10', cn: '10号线', en: 'Line 10', color: '#c1a7e2' }),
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
        block({ type: 'exit-badge', style: 'sh-yellow', code: '6' }),
        block({ type: 'text', layout: '1cn-1en', cn: '上海博物馆 · 人民公园', en: 'Shanghai Museum · People’s Park', align: 'left' }),
      ], 'left'),
      group([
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
    id: 'ms-mtr-exit-8x', name: '中環 · 出口與機場快綫大堂吊牌 (8倍)', system: 'mtr', category: '出入口导向',
    sizePreset: '1x8', themeMode: 'dark-blue', topRibbonColor: '#00888a',
    buildGroups: () => [
      group([
        block({ type: 'exit-badge', style: 'mtr-yellow', code: 'B1' }),
        block({ type: 'text', layout: '1cn-1en', cn: '德輔道中 · 置地廣場', en: 'Des Voeux Rd Central · Landmark', align: 'left' }),
      ], 'left'),
      group([
        block({ type: 'facility', symbolId: 'departures', frame: 'color-square', bgColor: '#00888a' }),
        block({ type: 'facility', symbolId: 'wheelchair', frame: 'none' }),
        block({ type: 'arrow', system: 'mtr', dir: 'right' }),
      ], 'right'),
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
        block({ type: 'line-badge', system: 'jr', variant: 'jr-code', code: 'JY', cn: '1·2', en: '', color: '#9acd32' }),
        block({ type: 'text', layout: 'ruby', cn: '山手線', ruby: 'やまのてせん', en: 'Yamanote Line', align: 'left' }),
        block({ type: 'divider', style: 'line' }),
        block({ type: 'line-badge', system: 'jr', variant: 'jr-code', code: 'JC', cn: '3·4', en: '', color: '#f15a22' }),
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
        block({ type: 'text', layout: 'ruby', cn: '南口', ruby: 'みなみぐち', en: 'South Exit', align: 'left' }),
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

  const variant = station.system === 'shanghai' ? 'sh-square'
    : station.system === 'mtr' ? 'mtr-pill'
    : station.system === 'jr' ? 'jr-code' : 'bj-classic'
  const exitStyle = station.system === 'shanghai' ? 'sh-yellow'
    : station.system === 'mtr' ? 'mtr-yellow'
    : station.system === 'jr' ? 'jr-yellow' : 'bj-box'

  const leftItems = [
    block({ type: 'arrow', system: station.system, dir: 'left' }),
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
    ...station.exits.slice(0, 2).map((code) => block({ type: 'exit-badge', style: exitStyle, code })),
    block({ type: 'text', layout: '1cn-1en', cn: '出口', en: 'Exit', align: 'right' }),
    block({ type: 'arrow', system: station.system, dir: 'right' }),
  ]

  doc.faces[0].groups = [group(leftItems, 'left'), group(rightItems, 'right')]
  doc.faces[1].groups = [group(leftItems.map((i) => ({ ...structuredClone(i), id: uid() })), 'left'), group(rightItems.map((i) => ({ ...structuredClone(i), id: uid() })), 'right')]
  return doc
}
