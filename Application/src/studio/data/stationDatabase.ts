import type { TransitSystem } from '../types/studio'

export interface TransitLineDef {
  system: TransitSystem
  code: string
  cn: string
  en: string
  color: string
  darkText?: boolean
}

export interface StationPresetRecord {
  id: string
  system: TransitSystem
  stationCn: string
  stationEn: string
  ruby?: string
  stationCodePrefix?: string
  stationCodeNum?: string
  extraTranslation?: string
  primaryLineCode: string
  secondaryLineCode?: string
  multiBranch?: boolean
  isTerminus?: boolean
  prevCn: string
  prevEn: string
  nextCn: string
  nextEn: string
  next2Cn?: string
  next2En?: string
  transfers: string[]
  exits: string[]
  tag: string
}

export const transitLines: TransitLineDef[] = [
  // ══════════════ 上海地铁 ══════════════
  { system: 'shanghai', code: '1', cn: '1号线', en: 'Line 1', color: '#e4002b' },
  { system: 'shanghai', code: '2', cn: '2号线', en: 'Line 2', color: '#97d700', darkText: true },
  { system: 'shanghai', code: '3', cn: '3号线', en: 'Line 3', color: '#fcd600', darkText: true },
  { system: 'shanghai', code: '4', cn: '4号线', en: 'Line 4', color: '#5f259f' },
  { system: 'shanghai', code: '5', cn: '5号线', en: 'Line 5', color: '#af1685' },
  { system: 'shanghai', code: '6', cn: '6号线', en: 'Line 6', color: '#d40068' },
  { system: 'shanghai', code: '7', cn: '7号线', en: 'Line 7', color: '#ed6f00' },
  { system: 'shanghai', code: '8', cn: '8号线', en: 'Line 8', color: '#0094d8' },
  { system: 'shanghai', code: '9', cn: '9号线', en: 'Line 9', color: '#71c5e8', darkText: true },
  { system: 'shanghai', code: '10', cn: '10号线', en: 'Line 10', color: '#c1a7e2', darkText: true },
  { system: 'shanghai', code: '11', cn: '11号线', en: 'Line 11', color: '#76232f' },
  { system: 'shanghai', code: '12', cn: '12号线', en: 'Line 12', color: '#007a53' },
  { system: 'shanghai', code: '13', cn: '13号线', en: 'Line 13', color: '#e782a9', darkText: true },
  { system: 'shanghai', code: '14', cn: '14号线', en: 'Line 14', color: '#626034' },
  { system: 'shanghai', code: '15', cn: '15号线', en: 'Line 15', color: '#b59a50', darkText: true },
  { system: 'shanghai', code: '16', cn: '16号线', en: 'Line 16', color: '#32bcae', darkText: true },
  { system: 'shanghai', code: '17', cn: '17号线', en: 'Line 17', color: '#b85a4f' },
  { system: 'shanghai', code: '18', cn: '18号线', en: 'Line 18', color: '#c4984f', darkText: true },
  { system: 'shanghai', code: '市域机场', cn: '市域机场线', en: 'Airport Link', color: '#1d78aa' },

  // ══════════════ 港铁 MTR ══════════════
  { system: 'mtr', code: 'ISL', cn: '港島綫', en: 'Island Line', color: '#0071ce' },
  { system: 'mtr', code: 'TWL', cn: '荃灣綫', en: 'Tsuen Wan Line', color: '#e2231a' },
  { system: 'mtr', code: 'KTL', cn: '觀塘綫', en: 'Kwun Tong Line', color: '#00ab4e' },
  { system: 'mtr', code: 'SIL', cn: '南港島綫', en: 'South Island Line', color: '#b6bd00', darkText: true },
  { system: 'mtr', code: 'TKL', cn: '將軍澳綫', en: 'Tseung Kwan O Line', color: '#7d499d' },
  { system: 'mtr', code: 'TCL', cn: '東涌綫', en: 'Tung Chung Line', color: '#f7943e', darkText: true },
  { system: 'mtr', code: 'DRL', cn: '迪士尼綫', en: 'Disneyland Resort', color: '#f173ac', darkText: true },
  { system: 'mtr', code: 'AEL', cn: '機場快綫', en: 'Airport Express', color: '#00888a' },
  { system: 'mtr', code: 'EAL', cn: '東鐵綫', en: 'East Rail Line', color: '#53b7e8', darkText: true },
  { system: 'mtr', code: 'TML', cn: '屯馬綫', en: 'Tuen Ma Line', color: '#923011' },

  // ══════════════ JR 东日本 ══════════════
  { system: 'jr', code: 'JY', cn: '山手線', en: 'Yamanote Line', color: '#9acd32', darkText: true },
  { system: 'jr', code: 'JC', cn: '中央線', en: 'Chūō Line', color: '#f15a22' },
  { system: 'jr', code: 'JK', cn: '京浜東北線', en: 'Keihin-Tōhoku', color: '#00b2e5', darkText: true },
  { system: 'jr', code: 'JB', cn: '中央・総武線', en: 'Chūō-Sōbu Line', color: '#ffd400', darkText: true },
  { system: 'jr', code: 'JA', cn: '埼京線', en: 'Saikyō Line', color: '#00ac9a' },
  { system: 'jr', code: 'JO', cn: '横須賀線', en: 'Yokosuka Line', color: '#0067c0' },
  { system: 'jr', code: 'JE', cn: '京葉線', en: 'Keiyō Line', color: '#c9252f' },
  { system: 'jr', code: 'JS', cn: '湘南新宿ライン', en: 'Shōnan-Shinjuku', color: '#e21f26' },
  { system: 'jr', code: 'JR', cn: '新幹線', en: 'Shinkansen', color: '#008c3c' },

  // ══════════════ 北京地铁 ══════════════
  { system: 'beijing', code: '1', cn: '1号线八通线', en: 'Line 1 / Batong', color: '#a4343a' },
  { system: 'beijing', code: '2', cn: '2号线', en: 'Line 2', color: '#004b87' },
  { system: 'beijing', code: '4', cn: '4号线大兴线', en: 'Line 4 / Daxing', color: '#008c95' },
  { system: 'beijing', code: '5', cn: '5号线', en: 'Line 5', color: '#aa0061' },
  { system: 'beijing', code: '6', cn: '6号线', en: 'Line 6', color: '#b58500' },
  { system: 'beijing', code: '7', cn: '7号线', en: 'Line 7', color: '#ffc56e', darkText: true },
  { system: 'beijing', code: '8', cn: '8号线', en: 'Line 8', color: '#009b77' },
  { system: 'beijing', code: '9', cn: '9号线', en: 'Line 9', color: '#97d700', darkText: true },
  { system: 'beijing', code: '10', cn: '10号线', en: 'Line 10', color: '#0092bc' },
  { system: 'beijing', code: '13', cn: '13号线', en: 'Line 13', color: '#f4da40', darkText: true },
  { system: 'beijing', code: '14', cn: '14号线', en: 'Line 14', color: '#ca9a8e', darkText: true },
  { system: 'beijing', code: '15', cn: '15号线', en: 'Line 15', color: '#653279' },
  { system: 'beijing', code: '16', cn: '16号线', en: 'Line 16', color: '#6ba539' },
  { system: 'beijing', code: '19', cn: '19号线', en: 'Line 19', color: '#d3a3c9', darkText: true },
  { system: 'beijing', code: '房山线', cn: '房山线', en: 'Fangshan Line', color: '#e46022' },
  { system: 'beijing', code: '昌平线', cn: '昌平线', en: 'Changping Line', color: '#d986ba', darkText: true },
  { system: 'beijing', code: '大兴机场线', cn: '大兴机场线', en: 'Daxing Airport', color: '#0049a5' },
]

export function linesBySystem(system: TransitSystem) {
  return transitLines.filter((line) => line.system === system)
}

export function findLine(system: TransitSystem, code: string) {
  return transitLines.find((line) => line.system === system && line.code === code) ?? linesBySystem(system)[0]
}

export const stationDatabase: StationPresetRecord[] = [
  // 上海地铁
  {
    id: 'sh-rmgc', system: 'shanghai', stationCn: '人民广场', stationEn: 'People’s Square',
    primaryLineCode: '2', secondaryLineCode: '1', prevCn: '南京东路', prevEn: 'East Nanjing Rd.',
    nextCn: '南京西路', nextEn: 'West Nanjing Rd.', transfers: ['1', '8'], exits: ['1', '2', '3', '19'], tag: '三线换乘枢纽',
  },
  {
    id: 'sh-ljz', system: 'shanghai', stationCn: '陆家嘴', stationEn: 'Lujiazui',
    primaryLineCode: '2', secondaryLineCode: '14', prevCn: '南京东路', prevEn: 'East Nanjing Rd.',
    nextCn: '浦东南路', nextEn: 'South Pudong Rd.', transfers: ['14'], exits: ['1', '2', '6'], tag: '金融中心换乘',
  },
  {
    id: 'sh-sjdd', system: 'shanghai', stationCn: '世纪大道', stationEn: 'Century Avenue',
    primaryLineCode: '2', secondaryLineCode: '4', prevCn: '浦东南路', prevEn: 'South Pudong Rd.',
    nextCn: '上海科技馆', nextEn: 'Science & Tech Museum', transfers: ['4', '6', '9'], exits: ['1', '6', '12'], tag: '四线换乘枢纽',
  },
  {
    id: 'sh-hqhcz', system: 'shanghai', stationCn: '虹桥火车站', stationEn: 'Hongqiao Railway Station',
    primaryLineCode: '2', secondaryLineCode: '10', multiBranch: true, prevCn: '虹桥2号航站楼', prevEn: 'Hongqiao Airport T2',
    nextCn: '国家会展中心', nextEn: 'National Exhibition Center', next2Cn: '诸光路', next2En: 'Zhuguang Rd.',
    transfers: ['10', '17', '市域机场'], exits: ['A', 'B', 'C', 'D'], tag: '综合交通枢纽',
  },

  // 港铁 MTR
  {
    id: 'mtr-cen', system: 'mtr', stationCn: '中環', stationEn: 'Central',
    primaryLineCode: 'ISL', secondaryLineCode: 'TWL', prevCn: '上環', prevEn: 'Sheung Wan',
    nextCn: '金鐘', nextEn: 'Admiralty', transfers: ['TWL', 'AEL', 'TCL'], exits: ['A', 'B1', 'C', 'D2', 'K'], tag: '核心换乘站',
  },
  {
    id: 'mtr-adm', system: 'mtr', stationCn: '金鐘', stationEn: 'Admiralty',
    primaryLineCode: 'ISL', secondaryLineCode: 'EAL', prevCn: '中環', prevEn: 'Central',
    nextCn: '灣仔', nextEn: 'Wan Chai', transfers: ['TWL', 'SIL', 'EAL'], exits: ['A', 'B', 'C1', 'D', 'E'], tag: '四线超级枢纽',
  },
  {
    id: 'mtr-mk', system: 'mtr', stationCn: '旺角', stationEn: 'Mong Kok',
    primaryLineCode: 'TWL', secondaryLineCode: 'KTL', prevCn: '油麻地', prevEn: 'Yau Ma Tei',
    nextCn: '太子', nextEn: 'Prince Edward', transfers: ['KTL'], exits: ['A1', 'B3', 'C4', 'D2', 'E2'], tag: '跨月台换乘',
  },
  {
    id: 'mtr-ket', system: 'mtr', stationCn: '堅尼地城', stationEn: 'Kennedy Town',
    primaryLineCode: 'ISL', isTerminus: true, prevCn: '香港大學', prevEn: 'HKU',
    nextCn: '', nextEn: '', transfers: [], exits: ['A', 'B', 'C'], tag: '终点车站',
  },

  // JR 东日本
  {
    id: 'jr-tyo', system: 'jr', stationCn: '東 京', stationEn: 'Tōkyō', ruby: 'とうきょう',
    stationCodePrefix: 'JY', stationCodeNum: '01', extraTranslation: '东京  ·  도쿄',
    primaryLineCode: 'JY', secondaryLineCode: 'JC', prevCn: '有楽町', prevEn: 'Yūrakuchō',
    nextCn: '神田', nextEn: 'Kanda', transfers: ['JC', 'JK', 'JO', 'JR'], exits: ['丸の内中央口', '八重洲北口'], tag: '中央枢纽大站',
  },
  {
    id: 'jr-sjk', system: 'jr', stationCn: '新 宿', stationEn: 'Shinjuku', ruby: 'しんじゅく',
    stationCodePrefix: 'JY', stationCodeNum: '17', extraTranslation: '新宿  ·  신주쿠',
    primaryLineCode: 'JY', secondaryLineCode: 'JC', prevCn: '代々木', prevEn: 'Yoyogi',
    nextCn: '新大久保', nextEn: 'Shin-Ōkubo', transfers: ['JC', 'JB', 'JA', 'JS'], exits: ['南口', '東口', '西口'], tag: '山手/中央换乘',
  },
  {
    id: 'jr-sby', system: 'jr', stationCn: '渋 谷', stationEn: 'Shibuya', ruby: 'しぶや',
    stationCodePrefix: 'JY', stationCodeNum: '20', extraTranslation: '涩谷  ·  시부야',
    primaryLineCode: 'JY', secondaryLineCode: 'JA', prevCn: '恵比寿', prevEn: 'Ebisu',
    nextCn: '原宿', nextEn: 'Harajuku', transfers: ['JA', 'JS'], exits: ['ハチ公口', '南改札'], tag: '山手/埼京换乘',
  },

  // 北京地铁 (1:1 对标 Central Go 示范站)
  {
    id: 'bj-ggz', system: 'beijing', stationCn: '郭公庄', stationEn: 'Guogongzhuang',
    primaryLineCode: '房山线', secondaryLineCode: '9', multiBranch: true,
    prevCn: '大葆台', prevEn: 'Dabaotai',
    nextCn: '白盆窑', nextEn: 'Baipenyao', next2Cn: '丰台科技园', next2En: 'Fengtai Kejiyuan',
    transfers: ['9'], exits: ['A', 'B', 'C', 'D'], tag: '多交路双色带站台',
  },
  {
    id: 'bj-xzm', system: 'beijing', stationCn: '西直门', stationEn: 'Xizhimen',
    primaryLineCode: '2', secondaryLineCode: '4', prevCn: '车公庄', prevEn: 'Chegongzhuang',
    nextCn: '积水潭', nextEn: 'Jishuitan', transfers: ['4', '13'], exits: ['A1', 'B', 'C', 'D'], tag: '经典三线换乘',
  },
  {
    id: 'bj-nlsl', system: 'beijing', stationCn: '南礼士路', stationEn: 'Nanlishilu',
    primaryLineCode: '1', prevCn: '木樨地', prevEn: 'Muxidi',
    nextCn: '复兴门', nextEn: 'Fuxingmen', transfers: [], exits: ['A', 'B', 'C', 'D'], tag: '普通车站',
  },
  {
    id: 'bj-fb', system: 'beijing', stationCn: '俸伯', stationEn: 'Fengbo',
    primaryLineCode: '15', isTerminus: true, prevCn: '顺义', prevEn: 'Shunyi',
    nextCn: '', nextEn: '', transfers: [], exits: ['A', 'B', 'C'], tag: '终点车站',
  },
]
