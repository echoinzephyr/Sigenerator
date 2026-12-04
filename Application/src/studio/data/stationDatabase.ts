import type { TransitSystem } from '../types/studio'

export interface TransitLineDef {
  system: TransitSystem
  code: string
  cn: string
  en: string
  color: string
  darkText?: boolean
  accent?: string
  suburban?: boolean
}

export interface StationPresetRecord {
  id: string
  system: TransitSystem
  stationCn: string
  stationEn: string
  ruby?: string
  threeLetterCode?: string
  stationZh?: string
  stationKo?: string
  prevCodeNum?: string
  nextCodeNum?: string
  stationCodePrefix?: string
  stationCodeNum?: string
  stationColor?: string
  cityZoneMarks?: string[]
  secondaryCodePrefix?: string
  secondaryCodeNum?: string
  routeStartCn?: string
  routeEndCn?: string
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
  { system: 'shanghai', code: '19', cn: '19号线', en: 'Line 19', color: '#f4a57b', darkText: true },
  { system: 'shanghai', code: '20', cn: '20号线', en: 'Line 20', color: '#00a859' },
  { system: 'shanghai', code: '21', cn: '21号线', en: 'Line 21', color: '#f5a600', darkText: true },
  { system: 'shanghai', code: '22', cn: '22号线', en: 'Line 22', color: '#562b63' },
  { system: 'shanghai', code: '23', cn: '23号线', en: 'Line 23', color: '#9fd17b', darkText: true },
  { system: 'shanghai', code: '浦江', cn: '浦江线', en: 'Pujiang Line', color: '#9fa0a0', darkText: true },
  { system: 'shanghai', code: '磁浮', cn: '磁浮线', en: 'Maglev Line', color: '#00687f', accent: '#c95b1c' },
  { system: 'shanghai', code: '市域机场', cn: '市域机场线', en: 'Airport Link', color: '#727171', suburban: true },
  { system: 'shanghai', code: '南汇', cn: '南汇线', en: 'Nanhui Line', color: '#727171', suburban: true },
  { system: 'shanghai', code: '金山', cn: '金山铁路', en: 'Jinshan Railway', color: '#727171', suburban: true },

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
  { system: 'jr', code: 'JC', cn: '中央線快速', en: 'Chūō Line (Rapid)', color: '#f15a22' },
  { system: 'jr', code: 'JB', cn: '中央・総武線', en: 'Chūō-Sōbu Line', color: '#ffd400', darkText: true },
  { system: 'jr', code: 'JK', cn: '京浜東北線', en: 'Keihin-Tōhoku Line', color: '#00b2e5', darkText: true },
  { system: 'jr', code: 'JT', cn: '東海道線', en: 'Tōkaidō Line', color: '#f68b1e', darkText: true },
  { system: 'jr', code: 'JU', cn: '上野東京ライン', en: 'Ueno-Tokyo Line', color: '#f68b1e', darkText: true },
  { system: 'jr', code: 'JS', cn: '湘南新宿ライン', en: 'Shōnan-Shinjuku Line', color: '#e21f26' },
  { system: 'jr', code: 'JA', cn: '埼京線', en: 'Saikyō Line', color: '#00ac9a' },
  { system: 'jr', code: 'JO', cn: '横須賀・総武快速線', en: 'Yokosuka / Sōbu Rapid Line', color: '#0067c0' },
  { system: 'jr', code: 'JE', cn: '京葉線', en: 'Keiyō Line', color: '#c9252f' },
  { system: 'jr', code: 'JI', cn: '鶴見線', en: 'Tsurumi Line', color: '#ffd400', darkText: true },
  { system: 'jr', code: 'JH', cn: '横浜線', en: 'Yokohama Line', color: '#7fc342', darkText: true },
  { system: 'jr', code: 'JN', cn: '南武線', en: 'Nambu Line', color: '#ffd400', darkText: true },
  { system: 'jr', code: 'JJ', cn: '常磐線快速', en: 'Jōban Line (Rapid)', color: '#00b261' },
  { system: 'jr', code: 'JL', cn: '常磐線各駅停車', en: 'Jōban Line (Local)', color: '#00a7a0' },
  { system: 'jr', code: 'JM', cn: '武蔵野線', en: 'Musashino Line', color: '#f15a22' },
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

// JR East, station numbering announcement (2016), appendix 1.
export const jrThreeLetterCodes = {
  東京: 'TYO', 神田: 'KND', 秋葉原: 'AKB', 上野: 'UEN',
  日暮里: 'NPR', 池袋: 'IKB', 新宿: 'SJK', 渋谷: 'SBY',
  恵比寿: 'EBS', 大崎: 'OSK', 品川: 'SGW', 浜松町: 'HMC',
  新橋: 'SMB', 赤羽: 'ABN', 浦和: 'URW', 大宮: 'OMY',
  大船: 'OFN', 戸塚: 'TTK', 横浜: 'YHM', 武蔵小杉: 'MKG',
  川崎: 'KWS',
} as const

export const stationDatabase: StationPresetRecord[] = [
  // 上海地铁
  {
    id: 'sh-rmgc', system: 'shanghai', stationCn: '人民广场', stationEn: 'People’s Square',
    routeStartCn: '陆家嘴', routeEndCn: '静安寺',
    primaryLineCode: '2', secondaryLineCode: '1', prevCn: '南京东路', prevEn: 'East Nanjing Rd.',
    nextCn: '南京西路', nextEn: 'West Nanjing Rd.', transfers: ['1', '8'], exits: ['1', '2', '3', '19'], tag: '三线换乘枢纽',
  },
  {
    id: 'sh-ljz', system: 'shanghai', stationCn: '陆家嘴', stationEn: 'Lujiazui',
    routeStartCn: '人民广场', routeEndCn: '世纪大道',
    primaryLineCode: '2', secondaryLineCode: '14', prevCn: '南京东路', prevEn: 'East Nanjing Rd.',
    nextCn: '浦东南路', nextEn: 'South Pudong Rd.', transfers: ['14'], exits: ['1', '2', '6'], tag: '金融中心换乘',
  },
  {
    id: 'sh-sjdd', system: 'shanghai', stationCn: '世纪大道', stationEn: 'Century Avenue',
    routeStartCn: '陆家嘴', routeEndCn: '世纪公园',
    primaryLineCode: '2', secondaryLineCode: '4', prevCn: '浦东南路', prevEn: 'South Pudong Rd.',
    nextCn: '上海科技馆', nextEn: 'Science & Tech Museum', transfers: ['4', '6', '9'], exits: ['1', '6', '12'], tag: '四线换乘枢纽',
  },
  {
    id: 'sh-hqhcz', system: 'shanghai', stationCn: '虹桥火车站', stationEn: 'Hongqiao Railway Station',
    routeStartCn: '虹桥1号航站楼', routeEndCn: '蟠祥路·国家会计学院',
    primaryLineCode: '2', secondaryLineCode: '10', multiBranch: true, prevCn: '虹桥2号航站楼', prevEn: 'Hongqiao Airport T2',
    nextCn: '国家会展中心', nextEn: 'National Exhibition Center', next2Cn: '诸光路', next2En: 'Zhuguang Rd.',
    transfers: ['10', '17', '市域机场'], exits: ['A', 'B', 'C', 'D'], tag: '综合交通枢纽',
  },

  {
    id: 'sh-xjh', system: 'shanghai', stationCn: '徐家汇', stationEn: 'Xujiahui',
    routeStartCn: '漕宝路', routeEndCn: '常熟路',
    primaryLineCode: '1', secondaryLineCode: '9', prevCn: '上海体育馆', prevEn: 'Shanghai Indoor Stadium',
    nextCn: '衡山路', nextEn: 'Hengshan Road', transfers: ['9', '11'], exits: ['1', '9', '14'], tag: '三线分层换乘',
  },
  {
    id: 'sh-jas', system: 'shanghai', stationCn: '静安寺', stationEn: 'Jing’an Temple',
    routeStartCn: '中山公园', routeEndCn: '人民广场',
    primaryLineCode: '2', secondaryLineCode: '7', prevCn: '江苏路', prevEn: 'Jiangsu Road',
    nextCn: '南京西路', nextEn: 'West Nanjing Road', transfers: ['7', '14'], exits: ['1', '3', '6'], tag: '静安商圈三线换乘',
  },
  {
    id: 'sh-njdl', system: 'shanghai', stationCn: '南京东路', stationEn: 'East Nanjing Road',
    routeStartCn: '南京西路', routeEndCn: '浦东南路',
    primaryLineCode: '2', secondaryLineCode: '10', prevCn: '人民广场', prevEn: 'People’s Square',
    nextCn: '陆家嘴', nextEn: 'Lujiazui', transfers: ['10'], exits: ['2', '3', '6'], tag: '步行街与外滩',
  },
  {
    id: 'sh-lyl', system: 'shanghai', stationCn: '龙阳路', stationEn: 'Longyang Road',
    routeStartCn: '上海科技馆', routeEndCn: '金科路',
    primaryLineCode: '2', secondaryLineCode: '磁浮', prevCn: '世纪公园', prevEn: 'Century Park',
    nextCn: '张江高科', nextEn: 'Zhangjiang Hi-Tech Park', transfers: ['7', '16', '18', '磁浮'], exits: ['2', '3', '6'], tag: '磁浮与四条地铁线',
  },
  {
    id: 'sh-shhcz', system: 'shanghai', stationCn: '上海火车站', stationEn: 'Shanghai Railway Station',
    routeStartCn: '新闸路', routeEndCn: '延长路',
    primaryLineCode: '1', secondaryLineCode: '3', prevCn: '汉中路', prevEn: 'Hanzhong Road',
    nextCn: '中山北路', nextEn: 'North Zhongshan Road', transfers: ['3', '4'], exits: ['1', '3', '6'], tag: '铁路枢纽与出站换乘',
  },
  {
    id: 'sh-shnz', system: 'shanghai', stationCn: '上海南站', stationEn: 'Shanghai South Railway Station',
    routeStartCn: '莲花路', routeEndCn: '上海体育馆',
    primaryLineCode: '1', secondaryLineCode: '3', prevCn: '锦江乐园', prevEn: 'Jinjiang Park',
    nextCn: '漕宝路', nextEn: 'Caobao Road', transfers: ['3', '15', '金山'], exits: ['1', '3', '5'], tag: '铁路及金山铁路换乘',
  },
  {
    id: 'sh-pvg', system: 'shanghai', stationCn: '浦东1号2号航站楼', stationEn: 'Pudong Airport Terminal 1 & 2',
    routeStartCn: '康桥东',
    primaryLineCode: '市域机场', secondaryLineCode: '2', isTerminus: true, prevCn: '上海国际旅游度假区', prevEn: 'Shanghai International Resort',
    nextCn: '', nextEn: '', transfers: ['2', '磁浮'], exits: ['T1', 'T2'], tag: '航站楼与机场快线换乘',
  },
  {
    id: 'sh-necc', system: 'shanghai', stationCn: '国家会展中心', stationEn: 'National Exhibition and Convention Center',
    routeStartCn: '虹桥2号航站楼',
    primaryLineCode: '2', secondaryLineCode: '17', prevCn: '虹桥火车站', prevEn: 'Hongqiao Railway Station',
    nextCn: '蟠祥路·国家会计学院', nextEn: 'Panxiang Road · National Accounting Institute', transfers: ['17'], exits: ['4', '5', '6', '8', '9'], tag: '进博会与虹桥商务区',
  },

  // 港铁 MTR
  {
    id: 'mtr-cen', system: 'mtr', stationCn: '中環', stationEn: 'Central',
    stationColor: '#a2272c',
    primaryLineCode: 'ISL', secondaryLineCode: 'TWL', prevCn: '上環', prevEn: 'Sheung Wan',
    nextCn: '金鐘', nextEn: 'Admiralty', transfers: ['TWL', 'AEL', 'TCL'], exits: ['A', 'B1', 'C', 'D2', 'K'], tag: '核心换乘站',
  },
  {
    id: 'mtr-adm', system: 'mtr', stationCn: '金鐘', stationEn: 'Admiralty',
    stationColor: '#284e91',
    primaryLineCode: 'ISL', secondaryLineCode: 'EAL', prevCn: '中環', prevEn: 'Central',
    nextCn: '灣仔', nextEn: 'Wan Chai', transfers: ['TWL', 'SIL', 'EAL'], exits: ['A', 'B', 'C1', 'D', 'E'], tag: '四线超级枢纽',
  },
  {
    id: 'mtr-mk', system: 'mtr', stationCn: '旺角', stationEn: 'Mong Kok',
    stationColor: '#ae3040',
    primaryLineCode: 'TWL', secondaryLineCode: 'KTL', prevCn: '油麻地', prevEn: 'Yau Ma Tei',
    nextCn: '太子', nextEn: 'Prince Edward', transfers: ['KTL'], exits: ['A1', 'B3', 'C4', 'D2', 'E2'], tag: '跨月台换乘',
  },
  {
    id: 'mtr-ket', system: 'mtr', stationCn: '堅尼地城', stationEn: 'Kennedy Town',
    stationColor: '#78bbae', primaryLineCode: 'ISL', isTerminus: true, prevCn: '香港大學', prevEn: 'HKU',
    nextCn: '', nextEn: '', transfers: [], exits: ['A', 'B', 'C'], tag: '终点车站',
  },
  {
    id: 'mtr-tst', system: 'mtr', stationCn: '尖沙咀', stationEn: 'Tsim Sha Tsui', stationColor: '#1c1e22',
    primaryLineCode: 'TWL', secondaryLineCode: 'TML', prevCn: '佐敦', prevEn: 'Jordan',
    nextCn: '金鐘', nextEn: 'Admiralty', transfers: ['TML'], exits: ['A1', 'E', 'L6'], tag: '步行轉乘尖東',
  },
  {
    id: 'mtr-cab', system: 'mtr', stationCn: '銅鑼灣', stationEn: 'Causeway Bay', stationColor: '#6d2c59',
    primaryLineCode: 'ISL', prevCn: '灣仔', prevEn: 'Wan Chai',
    nextCn: '天后', nextEn: 'Tin Hau', transfers: [], exits: ['A', 'D1', 'E', 'F1'], tag: '銅鑼灣商圈',
  },
  {
    id: 'mtr-kot', system: 'mtr', stationCn: '九龍塘', stationEn: 'Kowloon Tong', stationColor: '#68b5e2',
    primaryLineCode: 'KTL', secondaryLineCode: 'EAL', prevCn: '樂富', prevEn: 'Lok Fu',
    nextCn: '石硤尾', nextEn: 'Shek Kip Mei', transfers: ['EAL'], exits: ['A', 'C1', 'F'], tag: '觀塘綫及東鐵綫轉乘',
  },
  {
    id: 'mtr-huh', system: 'mtr', stationCn: '紅磡', stationEn: 'Hung Hom', stationColor: '#5b8a87',
    primaryLineCode: 'EAL', secondaryLineCode: 'TML', prevCn: '旺角東', prevEn: 'Mong Kok East',
    nextCn: '會展', nextEn: 'Exhibition Centre', transfers: ['TML'], exits: ['A1', 'B1', 'C'], tag: '東鐵綫及屯馬綫轉乘',
  },
  {
    id: 'mtr-hok', system: 'mtr', stationCn: '香港', stationEn: 'Hong Kong', stationColor: '#3b434c',
    primaryLineCode: 'AEL', secondaryLineCode: 'TCL', prevCn: '', prevEn: '',
    nextCn: '九龍', nextEn: 'Kowloon', transfers: ['TCL', 'ISL', 'TWL'], exits: ['A', 'D', 'E1', 'F'], tag: '機場快綫與市區預辦登機',
  },
  {
    id: 'mtr-kow', system: 'mtr', stationCn: '九龍', stationEn: 'Kowloon', stationColor: '#5d6670',
    primaryLineCode: 'AEL', secondaryLineCode: 'TCL', prevCn: '香港', prevEn: 'Hong Kong',
    nextCn: '青衣', nextEn: 'Tsing Yi', transfers: ['TCL'], exits: ['B', 'C', 'D1'], tag: '機場快綫與西九龍',
  },
  {
    id: 'mtr-air', system: 'mtr', stationCn: '機場', stationEn: 'Airport', stationColor: '#00888a',
    primaryLineCode: 'AEL', prevCn: '青衣', prevEn: 'Tsing Yi',
    nextCn: '博覽館', nextEn: 'AsiaWorld-Expo', transfers: [], exits: ['T1', 'T2'], tag: '香港國際機場',
  },
  {
    id: 'mtr-low', system: 'mtr', stationCn: '羅湖', stationEn: 'Lo Wu', stationColor: '#6da544',
    primaryLineCode: 'EAL', isTerminus: true, prevCn: '上水', prevEn: 'Sheung Shui',
    nextCn: '', nextEn: '', transfers: [], exits: ['A'], tag: '跨境口岸',
  },

  // JR 东日本
  {
    id: 'jr-tyo', system: 'jr', stationCn: '東 京', stationEn: 'Tōkyō', ruby: 'とうきょう',
    threeLetterCode: jrThreeLetterCodes.東京, stationZh: '东京', stationKo: '도쿄', prevCodeNum: '30', nextCodeNum: '02',
    stationCodePrefix: 'JY', stationCodeNum: '01', extraTranslation: '东京  ·  도쿄',
    cityZoneMarks: ['山', '区'], secondaryCodePrefix: 'JC', secondaryCodeNum: '01',
    primaryLineCode: 'JY', secondaryLineCode: 'JC', prevCn: '有楽町', prevEn: 'Yūrakuchō',
    nextCn: '神田', nextEn: 'Kanda', transfers: ['JC', 'JK', 'JO', 'JR'], exits: ['丸の内中央口', '八重洲北口'], tag: '中央枢纽大站',
  },
  {
    id: 'jr-sjk', system: 'jr', stationCn: '新 宿', stationEn: 'Shinjuku', ruby: 'しんじゅく',
    threeLetterCode: jrThreeLetterCodes.新宿, stationZh: '新宿', stationKo: '신주쿠', prevCodeNum: '18', nextCodeNum: '16',
    stationCodePrefix: 'JY', stationCodeNum: '17', extraTranslation: '新宿  ·  신주쿠',
    cityZoneMarks: ['山', '区'], secondaryCodePrefix: 'JC', secondaryCodeNum: '05',
    primaryLineCode: 'JY', secondaryLineCode: 'JC', prevCn: '代々木', prevEn: 'Yoyogi',
    nextCn: '新大久保', nextEn: 'Shin-Ōkubo', transfers: ['JC', 'JB', 'JA', 'JS'], exits: ['南口', '東口', '西口'], tag: '山手/中央换乘',
  },
  {
    id: 'jr-sby', system: 'jr', stationCn: '渋 谷', stationEn: 'Shibuya', ruby: 'しぶや',
    threeLetterCode: jrThreeLetterCodes.渋谷, stationZh: '涩谷', stationKo: '시부야', prevCodeNum: '21', nextCodeNum: '19',
    stationCodePrefix: 'JY', stationCodeNum: '20', extraTranslation: '涩谷  ·  시부야',
    cityZoneMarks: ['山', '区'], secondaryCodePrefix: 'JA', secondaryCodeNum: '10',
    primaryLineCode: 'JY', secondaryLineCode: 'JA', prevCn: '恵比寿', prevEn: 'Ebisu',
    nextCn: '原宿', nextEn: 'Harajuku', transfers: ['JA', 'JS'], exits: ['ハチ公口', '南改札'], tag: '山手/埼京换乘',
  },

  {
    id: 'jr-uen', system: 'jr', stationCn: '上野', stationEn: 'Ueno', ruby: 'うえの', cityZoneMarks: ['山', '区'],
    threeLetterCode: jrThreeLetterCodes.上野, stationZh: '上野', stationKo: '우에노', prevCodeNum: '04', nextCodeNum: '06',
    stationCodePrefix: 'JY', stationCodeNum: '05', secondaryCodePrefix: 'JK', secondaryCodeNum: '30',
    primaryLineCode: 'JY', secondaryLineCode: 'JK', prevCn: '御徒町', prevEn: 'Okachimachi',
    nextCn: '鶯谷', nextEn: 'Uguisudani', transfers: ['JK', 'JU', 'JJ', 'JR'], exits: ['公園口', '中央改札'], tag: '上野公園與新幹線',
  },
  {
    id: 'jr-ikb', system: 'jr', stationCn: '池袋', stationEn: 'Ikebukuro', ruby: 'いけぶくろ', cityZoneMarks: ['山', '区'],
    threeLetterCode: jrThreeLetterCodes.池袋, stationZh: '池袋', stationKo: '이케부쿠로', prevCodeNum: '12', nextCodeNum: '14',
    stationCodePrefix: 'JY', stationCodeNum: '13', secondaryCodePrefix: 'JA', secondaryCodeNum: '12',
    primaryLineCode: 'JY', secondaryLineCode: 'JA', prevCn: '大塚', prevEn: 'Ōtsuka',
    nextCn: '目白', nextEn: 'Mejiro', transfers: ['JA', 'JS'], exits: ['東口', '西口'], tag: '副都心换乘',
  },
  {
    id: 'jr-sgw', system: 'jr', stationCn: '品川', stationEn: 'Shinagawa', ruby: 'しながわ', cityZoneMarks: ['山', '区'],
    threeLetterCode: jrThreeLetterCodes.品川, stationZh: '品川', stationKo: '시나가와', prevCodeNum: '24', nextCodeNum: '26',
    stationCodePrefix: 'JY', stationCodeNum: '25', secondaryCodePrefix: 'JK', secondaryCodeNum: '20',
    primaryLineCode: 'JY', secondaryLineCode: 'JK', prevCn: '大崎', prevEn: 'Ōsaki',
    nextCn: '高輪ゲートウェイ', nextEn: 'Takanawa Gateway', transfers: ['JK', 'JT', 'JO'], exits: ['高輪口', '港南口'], tag: '东京南部铁路枢纽',
  },
  {
    id: 'jr-akb', system: 'jr', stationCn: '秋葉原', stationEn: 'Akihabara', ruby: 'あきはばら', cityZoneMarks: ['山', '区'],
    threeLetterCode: jrThreeLetterCodes.秋葉原, stationZh: '秋叶原', stationKo: '아키하바라', prevCodeNum: '02', nextCodeNum: '04',
    stationCodePrefix: 'JY', stationCodeNum: '03', secondaryCodePrefix: 'JB', secondaryCodeNum: '19',
    primaryLineCode: 'JY', secondaryLineCode: 'JB', prevCn: '神田', prevEn: 'Kanda',
    nextCn: '御徒町', nextEn: 'Okachimachi', transfers: ['JB', 'JK'], exits: ['電気街口', '昭和通り口'], tag: '电器街三线换乘',
  },
  {
    id: 'jr-yhm', system: 'jr', stationCn: '横浜', stationEn: 'Yokohama', ruby: 'よこはま', cityZoneMarks: ['浜'],
    threeLetterCode: jrThreeLetterCodes.横浜, stationZh: '横滨', stationKo: '요코하마', prevCodeNum: '04', nextCodeNum: '06',
    stationCodePrefix: 'JT', stationCodeNum: '05', secondaryCodePrefix: 'JO', secondaryCodeNum: '13',
    primaryLineCode: 'JT', secondaryLineCode: 'JO', prevCn: '川崎', prevEn: 'Kawasaki',
    nextCn: '戸塚', nextEn: 'Totsuka', transfers: ['JO', 'JK', 'JS'], exits: ['中央北改札', '中央南改札'], tag: '横浜市内枢纽',
  },
  {
    id: 'jr-omy', system: 'jr', stationCn: '大宮', stationEn: 'Ōmiya', ruby: 'おおみや',
    threeLetterCode: jrThreeLetterCodes.大宮, stationZh: '大宫', stationKo: '오미야', prevCodeNum: '06', nextCodeNum: '08',
    stationCodePrefix: 'JU', stationCodeNum: '07', secondaryCodePrefix: 'JA', secondaryCodeNum: '26',
    primaryLineCode: 'JU', secondaryLineCode: 'JA', prevCn: 'さいたま新都心', prevEn: 'Saitama-Shintoshin',
    nextCn: '土呂', nextEn: 'Toro', transfers: ['JA', 'JK', 'JS', 'JR'], exits: ['東口', '西口'], tag: '埼玉与新幹線枢纽',
  },
  {
    id: 'jr-nrt', system: 'jr', stationCn: '成田空港', stationEn: 'Narita Airport Terminal 1', ruby: 'なりたくうこう',
    stationZh: '成田机场', stationKo: '나리타공항', prevCodeNum: '36',
    stationCodePrefix: 'JO', stationCodeNum: '37', primaryLineCode: 'JO', isTerminus: true,
    prevCn: '空港第2ビル', prevEn: 'Narita Airport Terminal 2·3', nextCn: '', nextEn: '',
    transfers: [], exits: ['第1ターミナル'], tag: '成田エクスプレス',
  },
  {
    id: 'jr-hmc', system: 'jr', stationCn: '浜松町', stationEn: 'Hamamatsuchō', ruby: 'はままつちょう', cityZoneMarks: ['山', '区'],
    threeLetterCode: jrThreeLetterCodes.浜松町, stationZh: '滨松町', stationKo: '하마마츠초', prevCodeNum: '22', nextCodeNum: '24',
    stationCodePrefix: 'JK', stationCodeNum: '23', secondaryCodePrefix: 'JY', secondaryCodeNum: '28',
    primaryLineCode: 'JK', secondaryLineCode: 'JY', prevCn: '田町', prevEn: 'Tamachi',
    nextCn: '新橋', nextEn: 'Shimbashi', transfers: ['JY'], exits: ['北口', '南口'], tag: '东京单轨换乘',
  },
  {
    id: 'jr-mai', system: 'jr', stationCn: '舞浜', stationEn: 'Maihama', ruby: 'まいはま',
    stationZh: '舞滨', stationKo: '마이하마', prevCodeNum: '06', nextCodeNum: '08',
    stationCodePrefix: 'JE', stationCodeNum: '07', primaryLineCode: 'JE', prevCn: '葛西臨海公園', prevEn: 'Kasai-Rinkai Park',
    nextCn: '新浦安', nextEn: 'Shin-Urayasu', transfers: [], exits: ['南口', '北口'], tag: '东京迪士尼度假区',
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
