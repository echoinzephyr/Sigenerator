import type { Pictogram, PictogramSourceTier } from './pictograms'
import { wayfindingPaths as vectors } from './wayfindingPaths'
import type { TransitSystem } from '../studio/types/studio'

type SymbolPath = readonly [id: string, name: string, path: string, standardRef?: string, sourceTier?: PictogramSourceTier]

const snowflake = 'M44 13H56V41L80 27L86 37L62 51L86 65L80 75L56 61V89H44V61L20 75L14 65L38 51L14 37L20 27L44 41Z'

const shanghai: SymbolPath[] = [
  ['sh-metro-mark', '申通地铁', vectors['sh-metro-mark'], 'DB31/T 1104 §6.1 图2', 'official-spec'],
  ['sh-maglev', '磁浮列车', vectors['sh-maglev'], 'DB31/T 1104 图B.4', 'official-spec'],
  ['sh-suburban-rail', '市域铁路', vectors['sh-suburban-rail'], 'DB31/T 1104 图B.4', 'official-spec'],
  ['sh-security-check', '进站安检 / 安全保卫', vectors['sh-security-check'], 'DB31/T 1104 图B.2 · 安全保卫', 'official-spec'],
  ['sh-qr-gate', '扫码过闸', 'M10 9H60V83Q60 91 52 91H18Q10 91 10 83ZM17 20V77H53V20ZM22 29H34V41H22ZM25 32V38H31V32ZM37 29H49V41H37ZM40 32V38H46V32ZM22 44H34V56H22ZM25 47V53H31V47ZM38 45H44V51H49V57H38ZM67 45H86L93 54V91H65V61H75V84H84V57L80 54H67Z'],
  ['sh-ticket-machine', '自动售票充值', vectors['sh-ticket-machine'], 'GB/T 10001.1-2012 表1 · 049', 'official-spec'],
  ['sh-service-center', '服务中心', vectors['sh-service-center'], 'DB31/T 1104 图B.2', 'official-spec'],
  ['sh-strong-cool', '强冷车厢', snowflake + ' M10 13H17V28H10ZM83 13H90V28H83ZM10 73H17V88H10ZM83 73H90V88H83Z'],
  ['sh-weak-cool', '弱冷车厢', 'M25 16H35V33L49 24L54 32L40 41L54 50L49 58L35 49V66H25V49L11 58L6 50L20 41L6 32L11 24L25 33ZM42 72H76Q86 72 83 64H92Q96 81 76 81H42ZM58 55H80Q89 55 87 46H95Q98 63 80 63H58Z'],
  ['sh-boarding-ramp', '无障碍渡板', 'M34 18A8 8 0 1 1 50 18A8 8 0 1 1 34 18ZM40 29H49L51 42H67V50H44ZM46 54H73L81 70L91 68L93 75L76 80L67 62H47ZM37 37L39 46Q27 51 28 63Q29 75 41 78Q52 80 58 69L65 72Q57 88 40 86Q23 83 20 67Q17 49 37 37ZM7 91L94 78V88L7 98Z'],
  ['sh-out-transfer', '出站换乘', 'M10 13H55V24H21V76H55V87H10ZM35 31L36 22L55 37L36 52V43H25V31ZM53 56H74V43L94 63L74 83V70H53Z'],
  ['sh-no-leaning', '请勿倚靠屏蔽门', vectors['sh-no-leaning'], 'GB 2894-2008 表1 · 1-21', 'official-spec'],
  ['sh-nursing-room', '母婴室', vectors['sh-nursing-room'], 'DB31/T 1104 图B.3', 'official-spec'],
  ['sh-bus-hub', '公交枢纽 / 公共汽车', vectors['bus'], 'DB31/T 1104 图B.4 · 公共汽车', 'official-spec'],
  ['sh-aed', '自动体外除颤器 AED', vectors['sh-aed'], 'ISO 7010-E010', 'official-spec'],
  ['sh-fire-extinguisher', '手提式灭火器', vectors['sh-fire-extinguisher'], 'GB 13495.1-2015 表4 · 3-12', 'official-spec'],
  ['sh-fire-hydrant', '地上消火栓', vectors['sh-fire-hydrant'], 'GB 13495.1-2015 表4 · 3-17', 'official-spec'],
  ['sh-emergency-stop', '紧急停车按钮', vectors['sh-emergency-stop'], 'ISO 7010-E020', 'official-spec'],
  ['sh-no-food', '禁止饮食', vectors['sh-no-food'], 'ISO 7010-P022', 'official-spec'],
  ['sh-accessible-elevator', '无障碍电梯', vectors['sh-accessible-elevator'], 'DB31/T 1104 图B.1', 'official-spec'],
  ['sh-airport', '民航机场', vectors['sh-airport'], 'DB31/T 1104 图B.4', 'official-spec'],
]

const mtr: SymbolPath[] = [
  ['mtr-mark', '港鐵標誌', vectors['mtr-mark'], '港鐵機場快綫服務指南 · 港鐵標誌', 'official-manual'],
  ['mtr-airport-express', '機場快綫', vectors['mtr-airport-express'], 'MTR Airport Express Service Guide · line emblem', 'official-manual'],
  ['mtr-intown-checkin', '市區預辦登機', vectors['mtr-intown-checkin']],
  ['mtr-octopus', '八達通', 'M14 38H62Q67 38 67 43V76Q67 81 62 81H14Q9 81 9 76V43Q9 38 14 38ZM17 48V56H59V48ZM18 65V73H33V65ZM66 29L70 22Q84 31 84 51H76Q76 38 66 29ZM73 17L77 10Q96 23 96 51H88Q88 29 73 17Z'],
  ['mtr-first-class', '東鐵綫頭等', 'M18 13H82Q89 13 89 20V80Q89 87 82 87H18Q11 87 11 80V20Q11 13 18 13ZM53 25L35 37V47L46 42V67H36V75H66V67H56V25Z'],
  ['mtr-customer-service', '客務中心', vectors['mtr-customer-service'], 'MTR Ho Man Tin station layout legend', 'official-manual'],
  ['mtr-accessible-toilet', '暢通易達洗手間', vectors['mtr-accessible-toilet'], 'MTR Ho Man Tin station layout legend / HKRS 2026', 'official-manual'],
  ['mtr-babycare', '育嬰間', vectors['mtr-babycare'], 'MTR Central station layout legend', 'official-manual'],
  ['mtr-taxi', '的士站', vectors['mtr-taxi'], 'MTR Hong Kong station street map legend', 'official-manual'],
  ['mtr-minibus', '專綫小巴', vectors['mtr-minibus'], 'MTR Hong Kong station street map legend', 'official-manual'],
  ['mtr-feeder-bus', '港鐵接駁巴士', vectors['mtr-feeder-bus'], 'MTR Ho Man Tin e-passenger guide', 'official-manual'],
  ['mtr-boundary', '過境口岸', 'M13 17H43V83H13ZM21 26V65H35V26ZM57 17H87V83H57ZM65 26V65H79V26ZM46 34V16H54V34ZM46 45H54V55H46ZM46 66H54V84H46Z'],
  ['mtr-no-food', '禁止飲食', vectors['sh-no-food'], 'ISO 7010-P022 / MTR By-laws §27', 'official-spec'],
  ['mtr-no-smoking', '禁止吸煙', vectors['mtr-no-smoking'], 'ISO 7010-P002 / MTR By-laws §23', 'official-spec'],
]

const jr: SymbolPath[] = [
  ['jr-ticket-gate', '改札口', 'M10 41L25 25H39V46L31 56V88H10ZM17 49H24V57H17ZM61 25H75L90 41V88H69V56L61 46ZM76 49V57H83V49ZM37 58H53V49L66 63L53 77V68H37Z'],
  ['jr-fare-adjustment', '精算機', 'M15 11H70V58H85V88H15ZM24 21V45H61V21ZM24 53V61H50V53ZM24 69V78H47V69ZM57 65V78H76V65Z'],
  ['jr-midori-madoguchi', 'みどりの窓口', vectors['jr-midori-madoguchi'], 'JR東日本 歴史案内サインマニュアル', 'official-manual'],
  ['jr-reserved-machine', '指定席券売機', 'M15 10H85V90H15ZM23 18V58H77V18ZM26 70V79H74V70ZM33 24H42V42H60V34H67V48H64V55H57V48H34ZM54 29A6 6 0 1 1 66 29A6 6 0 1 1 54 29Z'],
  ['jr-ic-card', 'IC カード', 'M10 61H60V91H10ZM18 69V80H33V69ZM68 68L74 59L89 68L84 77ZM21 46Q21 32 35 32V39Q28 39 28 46ZM10 46Q10 22 35 21V28Q17 28 17 46ZM41 13L92 43L79 66L28 36ZM43 22L38 31L77 54L82 45Z'],
  ['jr-coin-locker', 'コインロッカー', vectors['jr-coin-locker'], 'JR東日本 歴史案内サインマニュアル', 'official-manual'],
  ['jr-shinkansen', '新幹線', 'M6 71Q19 60 33 39Q44 24 64 24H94V69Q81 76 52 78H12Q5 78 6 71ZM40 47L32 58H49Q68 58 76 47ZM80 36V44H90V36ZM14 84H90V91H14Z'],
  ['jr-limited-express', '特急列車', 'M36 22Q50 16 64 22L76 37V72L66 79L75 90H64L56 79H44L36 90H25L34 79L24 72V37ZM34 41V55H66V41ZM33 64V70H42V64ZM58 64V70H67V64ZM12 27H22V35H12ZM78 27H88V35H78Z'],
  ['jr-green-car', 'グリーン車', 'M50 44C30 38 18 27 25 16C32 4 45 12 50 19C55 12 68 4 75 16C82 27 70 38 50 44ZM44 50C38 70 27 82 16 75C4 68 12 55 19 50C12 45 4 32 16 25C27 18 38 30 44 50ZM56 50C62 30 73 18 84 25C96 32 88 45 81 50C88 55 96 68 84 75C73 82 62 70 56 50ZM50 56C70 62 82 73 75 84C68 96 55 88 50 81C45 88 32 96 25 84C18 73 30 62 50 56Z'],
  ['jr-women-only', '女性専用車', 'M39 19A11 11 0 1 1 61 19A11 11 0 1 1 39 19ZM36 35H64L80 69H63V91H53V69H47V91H37V69H20ZM84 24H90V46H84ZM76 32H98V38H76Z'],
  ['jr-priority-seat', '優先席', 'M28 25A10 10 0 1 1 48 25A10 10 0 1 1 28 25ZM31 38H42L48 52H61L68 62H58L52 57H45L43 61H62L71 80H60L53 70H33ZM17 44H25L31 72H54V81H39V91H30V81H25ZM72 24Q82 17 88 24Q97 34 80 45Q63 34 68 27Z'],
  ['jr-mild-ac', '弱冷房車', 'M18 23H82V32H18ZM12 44H62Q72 44 72 35H81Q81 53 62 53H12ZM28 64H73Q83 64 83 55H92Q92 73 73 73H28ZM16 81H59V90H16Z'],
  ['jr-bus-terminal', 'バスターミナル', vectors['jr-bus-terminal'], 'JR東日本 歴史案内サインマニュアル', 'official-manual'],
  ['jr-taxi-stand', 'タクシーのりば', vectors['jr-taxi-stand'], 'JR東日本 歴史案内サインマニュアル', 'official-manual'],
  ['jr-restroom', '化粧室', vectors['jr-restroom'], 'JR東日本 歴史案内サインマニュアル', 'official-manual'],
  ['jr-men', '男子化粧室', vectors['jr-men'], 'JR東日本 歴史案内サインマニュアル', 'official-manual'],
  ['jr-women', '女子化粧室', vectors['jr-women'], 'JR東日本 歴史案内サインマニュアル', 'official-manual'],
  ['jr-nursing', '授乳室', vectors['jr-nursing'], 'JR東日本 歴史案内サインマニュアル', 'official-manual'],
  ['jr-drinking-water', '飲料水', vectors['jr-drinking-water'], 'JR東日本 歴史案内サインマニュアル', 'official-manual'],
  ['jr-waiting-room', '待合室', vectors['jr-waiting-room'], 'JR東日本 歴史案内サインマニュアル', 'official-manual'],
  ['jr-restaurant', 'レストラン', vectors['jr-restaurant'], 'JR東日本 歴史案内サインマニュアル', 'official-manual'],
  ['jr-cafe', '喫茶', vectors['jr-cafe'], 'JR東日本 歴史案内サインマニュアル', 'official-manual'],
  ['jr-bar', 'バー', vectors['jr-bar'], 'JR東日本 歴史案内サインマニュアル', 'official-manual'],
  ['jr-smoking-area', '喫煙所', vectors['jr-smoking-area'], 'JR東日本 歴史案内サインマニュアル', 'official-manual'],
  ['jr-first-aid', '救護室', vectors['jr-first-aid'], 'JR東日本 歴史案内サインマニュアル', 'official-manual'],
  ['jr-currency-exchange', '両替', vectors['jr-currency-exchange'], 'JR東日本 歴史案内サインマニュアル', 'official-manual'],
  ['jr-telephone', '電話', vectors['jr-telephone'], 'JR東日本 歴史案内サインマニュアル', 'official-manual'],
  ['jr-international-phone', '国際電話', vectors['jr-international-phone'], 'JR東日本 歴史案内サインマニュアル', 'official-manual'],
  ['jr-post', '郵便局', vectors['jr-post'], 'JR東日本 歴史案内サインマニュアル', 'official-manual'],
  ['jr-lost-found', 'お忘れ物承り所', vectors['jr-lost-found'], 'JR東日本 歴史案内サインマニュアル', 'official-manual'],
  ['jr-info', '案内所', vectors['jr-info'], 'JR東日本 歴史案内サインマニュアル', 'official-manual'],
  ['jr-escalator-up', '上りエスカレーター', vectors['jr-escalator-up'], 'JR東日本 歴史案内サインマニュアル', 'official-manual'],
  ['jr-escalator-down', '下りエスカレーター', vectors['jr-escalator-down'], 'JR東日本 歴史案内サインマニュアル', 'official-manual'],
  ['jr-elevator', 'エレベーター', vectors['jr-elevator'], 'JR東日本 歴史案内サインマニュアル', 'official-manual'],
  ['jr-stairs', '階段', vectors['jr-stairs'], 'JR東日本 歴史案内サインマニュアル', 'official-manual'],
  ['jr-parking', '駐車場', vectors['jr-parking'], 'JR東日本 歴史案内サインマニュアル', 'official-manual'],
  ['jr-rental-car', 'レンタカー', vectors['jr-rental-car'], 'JR東日本 歴史案内サインマニュアル', 'official-manual'],
  ['jr-airport', '空港', vectors['jr-airport'], 'JR東日本 歴史案内サインマニュアル', 'official-manual'],
  ['jr-baggage-check-in', '手荷物チェックイン', vectors['jr-baggage-check-in'], 'JR東日本 歴史案内サインマニュアル', 'official-manual'],
  ['jr-accessible', '身体障害者用施設', vectors['jr-accessible'], 'JR東日本 歴史案内サインマニュアル', 'official-manual'],
  ['jr-ticket-office', 'きっぷうりば', vectors['jr-ticket-office'], 'JR東日本 歴史案内サインマニュアル', 'official-manual'],
  ['jr-view-plaza', 'びゅうプラザ', vectors['jr-view-plaza'], 'JR東日本 歴史案内サインマニュアル', 'official-manual'],
  ['jr-station-office', '駅事務室', vectors['jr-station-office'], 'JR東日本 歴史案内サインマニュアル', 'official-manual'],
  ['jr-no-smoking', '禁煙', vectors['jr-no-smoking'], 'JR東日本 歴史案内サインマニュアル', 'official-manual'],
  ['jr-no-entry', '進入禁止', vectors['jr-no-entry'], 'JR東日本 歴史案内サインマニュアル', 'official-manual'],
  ['jr-mark', 'JR 東日本標誌', vectors['jr-mark'], 'JR East · 2016 station numbering, p.2', 'official-manual'],
]

export const systemFeaturedPictograms: Record<TransitSystem, readonly string[]> = {
  shanghai: shanghai.map(([id]) => id),
  mtr: mtr.map(([id]) => id),
  jr: jr.map(([id]) => id),
  beijing: [],
}

function toPictograms(category: string, symbols: SymbolPath[]): Pictogram[] {
  return symbols.map(([id, name, d, standardRef, sourceTier = 'extended']) => ({
    id, name, category, sourceTier, standardRef, paths: [{ d, fillRule: 'evenodd' }],
  }))
}

export const transitPictograms = [
  ...toPictograms('上海地铁', shanghai),
  ...toPictograms('港铁 MTR', mtr),
  ...toPictograms('JR 东日本', jr),
]
