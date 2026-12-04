import { gbPictograms } from './gbPictograms'
import { transitPictograms } from './transitPictograms'

export { systemFeaturedPictograms, transitPictograms } from './transitPictograms'

export interface Pictogram {
  id: string
  name: string
  category: string
  /** Solid-filled ISO 7001 / JIS Z 8210 / GB 10001 silhouette paths in 0..100 viewBox */
  paths: { d: string; fillRule?: 'nonzero' | 'evenodd'; opacity?: number }[]
}

const p = (d: string, fillRule: 'nonzero' | 'evenodd' = 'nonzero', opacity?: number) => ({ d, fillRule, opacity })

/**
 * 62 authentic solid-filled transit & public-information pictograms (0..100 viewBox).
 * Designed after ISO 7001, JIS Z 8210, GB/T 10001, and AIGA public signage standards.
 */
export const pictograms: Pictogram[] = [
  // ══════════════ 交通方式 (14) ══════════════
  {
    id: 'subway', name: '地铁', category: '交通方式',
    paths: [
      p('M10 88 V44 A40 40 0 0 1 90 44 V88 H78 V44 A28 28 0 0 0 22 44 V88 Z', 'nonzero', 0.35),
      p('M32 22 H68 A10 10 0 0 1 78 32 V68 A8 8 0 0 1 70 76 H30 A8 8 0 0 1 22 68 V32 A10 10 0 0 1 32 22 Z M30 33 V50 H70 V33 Z M34 62 A4.5 4.5 0 1 0 34 71 A4.5 4.5 0 1 0 34 62 Z M66 62 A4.5 4.5 0 1 0 66 71 A4.5 4.5 0 1 0 66 62 Z', 'evenodd'),
      p('M31 80 L22 93 H32 L40 80 Z M69 80 L78 93 H68 L60 80 Z'),
    ],
  },
  {
    id: 'high-speed-rail', name: '高铁 / 动车', category: '交通方式',
    paths: [
      p('M12 68 C16 40 34 24 62 24 H88 V68 Z M40 34 L28 50 H54 V34 Z M60 34 V50 H80 V34 Z', 'evenodd'),
      p('M10 76 H90 V84 H10 Z'),
    ],
  },
  {
    id: 'rail', name: '国铁 / 火车', category: '交通方式',
    paths: [
      p('M26 12 H74 A10 10 0 0 1 84 22 V68 A10 10 0 0 1 74 78 H26 A10 10 0 0 1 16 68 V22 A10 10 0 0 1 26 12 Z M26 24 V48 H74 V24 Z M32 58 A5.5 5.5 0 1 0 32 69 A5.5 5.5 0 1 0 32 58 Z M68 58 A5.5 5.5 0 1 0 68 69 A5.5 5.5 0 1 0 68 58 Z', 'evenodd'),
      p('M32 82 L20 94 H32 L42 82 Z M68 82 L80 94 H68 L58 82 Z'),
    ],
  },
  {
    id: 'tram', name: '轻轨 / 电车', category: '交通方式',
    paths: [
      p('M30 8 H70 V14 H54 V22 H70 A10 10 0 0 1 80 32 V70 A8 8 0 0 1 72 78 H28 A8 8 0 0 1 20 70 V32 A10 10 0 0 1 30 22 H46 V14 H30 Z M28 32 V52 H72 V32 Z M34 61 A4.5 4.5 0 1 0 34 70 A4.5 4.5 0 1 0 34 61 Z M66 61 A4.5 4.5 0 1 0 66 70 A4.5 4.5 0 1 0 66 61 Z', 'evenodd'),
      p('M32 82 L22 93 H33 L42 82 Z M68 82 L78 93 H67 L58 82 Z'),
    ],
  },
  {
    id: 'bus', name: '公交车', category: '交通方式',
    paths: [
      p('M22 14 H78 A10 10 0 0 1 88 24 V74 H80 V84 A5 5 0 0 1 70 84 V74 H30 V84 A5 5 0 0 1 20 84 V74 H12 V24 A10 10 0 0 1 22 14 Z M22 25 V50 H78 V25 Z M28 59 A5 5 0 1 0 28 69 A5 5 0 1 0 28 59 Z M72 59 A5 5 0 1 0 72 69 A5 5 0 1 0 72 59 Z', 'evenodd'),
    ],
  },
  {
    id: 'brt', name: '快速公交 BRT', category: '交通方式',
    paths: [
      p('M14 26 H80 A8 8 0 0 1 88 34 V72 H12 V34 A8 8 0 0 1 14 26 Z M20 34 V52 H44 V34 Z M52 34 V52 H78 V34 Z', 'evenodd'),
      p('M26 72 A9 9 0 1 0 26 90 A9 9 0 1 0 26 72 Z M72 72 A9 9 0 1 0 72 90 A9 9 0 1 0 72 72 Z'),
      p('M12 14 H60 L54 20 H12 Z'),
    ],
  },
  {
    id: 'taxi', name: '出租车', category: '交通方式',
    paths: [
      p('M38 14 H62 V24 H38 Z'),
      p('M24 26 H76 L86 48 V74 H78 V84 A5 5 0 0 1 68 84 V74 H32 V84 A5 5 0 0 1 22 84 V74 H14 V48 Z M28 33 L22 48 H78 L72 33 Z M27 56 A5 5 0 1 0 27 66 A5 5 0 1 0 27 56 Z M73 56 A5 5 0 1 0 73 66 A5 5 0 1 0 73 56 Z', 'evenodd'),
    ],
  },
  {
    id: 'departures', name: '机场出发', category: '交通方式',
    paths: [
      p('M10 82 H90 V90 H10 Z'),
      p('M89 35 C92 34 94 37 92 40 L76 50 L24 68 L10 56 L17 53 L28 57 L48 48 L26 26 L36 22 L64 41 L82 34 C85 33 87 35 89 35 Z'),
    ],
  },
  {
    id: 'arrivals', name: '机场到达', category: '交通方式',
    paths: [
      p('M10 82 H90 V90 H10 Z'),
      p('M86 67 C89 69 87 73 83 72 L64 66 L14 48 L12 32 L19 34 L25 44 L46 51 L48 20 L58 23 L63 56 L82 63 C84 64 85 65 86 67 Z'),
    ],
  },
  {
    id: 'ferry', name: '轮渡', category: '交通方式',
    paths: [
      p('M38 14 H62 V28 H76 V48 L50 38 L24 48 V28 H38 Z'),
      p('M14 52 L50 40 L86 52 L76 74 H24 Z'),
      p('M10 82 Q23 76 36 82 T64 82 T90 82 V90 Q77 84 64 90 T36 90 T10 90 Z'),
    ],
  },
  {
    id: 'coach', name: '长途客运', category: '交通方式',
    paths: [
      p('M10 22 H82 A8 8 0 0 1 90 30 V72 H10 Z M18 30 V50 H38 V30 Z M44 30 V50 H64 V30 Z M70 30 V50 H83 V30 Z', 'evenodd'),
      p('M26 72 A9 9 0 1 0 26 90 A9 9 0 1 0 26 72 Z M72 72 A9 9 0 1 0 72 90 A9 9 0 1 0 72 72 Z'),
    ],
  },
  {
    id: 'parking', name: '停车场 P', category: '交通方式',
    paths: [
      p('M18 12 H58 C74 12 84 22 84 37 C84 52 74 62 58 62 H36 V88 H18 Z M36 27 V47 H55 C62 47 66 43 66 37 C66 31 62 27 55 27 Z', 'evenodd'),
    ],
  },
  {
    id: 'bicycle', name: '自行车', category: '交通方式',
    paths: [
      p('M25 52 A18 18 0 1 0 25 88 A18 18 0 1 0 25 52 Z M25 60 A10 10 0 1 1 25 80 A10 10 0 1 1 25 60 Z', 'evenodd'),
      p('M75 52 A18 18 0 1 0 75 88 A18 18 0 1 0 75 52 Z M75 60 A10 10 0 1 1 75 80 A10 10 0 1 1 75 60 Z', 'evenodd'),
      p('M32 30 H44 L54 54 L66 30 H58 V23 H74 L79 70 L72 71 L68 38 L54 68 H24 L42 36 H32 Z'),
    ],
  },
  {
    id: 'ride-hail', name: '网约车', category: '交通方式',
    paths: [
      p('M22 36 H78 L86 56 V78 H77 V86 A5 5 0 0 1 67 86 V78 H33 V86 A5 5 0 0 1 23 86 V78 H14 V56 Z M28 43 L23 55 H77 L72 43 Z M27 62 A4.5 4.5 0 1 0 27 71 A4.5 4.5 0 1 0 27 62 Z M73 62 A4.5 4.5 0 1 0 73 71 A4.5 4.5 0 1 0 73 62 Z', 'evenodd'),
      p('M34 22 A24 24 0 0 1 66 22 L61 27 A17 17 0 0 0 39 27 Z M42 30 A12 12 0 0 1 58 30 L53 34 A6 6 0 0 0 47 34 Z'),
    ],
  },

  // ══════════════ 站内设施 (16) ══════════════
  {
    id: 'elevator', name: '直梯', category: '站内设施',
    paths: [
      p('M32 8 L45 22 H19 Z M68 22 L81 8 H55 Z'),
      p('M16 28 H84 V92 H16 Z M24 36 V84 H76 V36 Z', 'evenodd'),
      p('M40 42 A5.5 5.5 0 1 0 40 53 A5.5 5.5 0 1 0 40 42 Z M32 56 H48 V70 H45 V82 H35 V70 H32 Z'),
      p('M60 42 A5.5 5.5 0 1 0 60 53 A5.5 5.5 0 1 0 60 42 Z M52 56 H68 V70 H65 V82 H55 V70 H52 Z'),
    ],
  },
  {
    id: 'escalator-up', name: '向上扶梯', category: '站内设施',
    paths: [
      p('M62 12 H88 V38 H80 V25 L66 39 L60 33 L74 19 H62 Z'),
      p('M44 20 A7 7 0 1 0 44 34 A7 7 0 1 0 44 20 Z M36 37 H52 V56 L36 72 Z'),
      p('M10 72 H28 L66 34 H90 A10 10 0 0 1 90 54 H74 L36 92 H10 A10 10 0 0 1 10 72 Z M28 79 H12 A3 3 0 0 0 12 85 H33 L71 47 H88 A3 3 0 0 0 88 41 H69 Z', 'evenodd'),
    ],
  },
  {
    id: 'escalator-down', name: '向下扶梯', category: '站内设施',
    paths: [
      p('M12 12 H38 V20 H25 L39 34 L33 40 L19 26 V38 H12 Z'),
      p('M56 20 A7 7 0 1 0 56 34 A7 7 0 1 0 56 20 Z M48 37 H64 V72 L48 56 Z'),
      p('M10 34 H34 L72 72 H90 A10 10 0 0 1 90 92 H64 L26 54 H10 A10 10 0 0 1 10 34 Z M12 41 A3 3 0 0 0 12 47 H29 L67 85 H88 A3 3 0 0 0 88 79 H70 L31 41 Z', 'evenodd'),
    ],
  },
  {
    id: 'stairs', name: '楼梯', category: '站内设施',
    paths: [
      p('M10 90 V76 H28 V60 H46 V44 H64 V28 H90 V90 Z'),
      p('M35 16 A6.5 6.5 0 1 0 35 29 A6.5 6.5 0 1 0 35 16 Z M28 32 H42 L48 45 L42 48 L38 40 L34 52 L24 62 L19 57 L27 48 L29 38 Z'),
    ],
  },
  {
    id: 'restroom', name: '卫生间', category: '站内设施',
    paths: [
      p('M47 12 H53 V88 H47 Z'),
      p('M26 14 A7.5 7.5 0 1 0 26 29 A7.5 7.5 0 1 0 26 14 Z M15 33 H37 A5 5 0 0 1 42 38 V58 H36 V42 H34 V88 H27 V62 H25 V88 H18 V42 H16 V58 H10 V38 A5 5 0 0 1 15 33 Z'),
      p('M74 14 A7.5 7.5 0 1 0 74 29 A7.5 7.5 0 1 0 74 14 Z M65 33 H83 L90 58 H84 L79 42 L86 68 H79 V88 H73 V68 H75 V88 H69 V68 H62 L69 42 L64 58 H58 Z'),
    ],
  },
  {
    id: 'men', name: '男厕', category: '站内设施',
    paths: [
      p('M50 11 A9.5 9.5 0 1 0 50 30 A9.5 9.5 0 1 0 50 11 Z'),
      p('M34 34 H66 A7 7 0 0 1 73 41 V64 H65 V44 H62 V90 H52 V64 H48 V90 H38 V44 H35 V64 H27 V41 A7 7 0 0 1 34 34 Z'),
    ],
  },
  {
    id: 'women', name: '女厕', category: '站内设施',
    paths: [
      p('M50 11 A9.5 9.5 0 1 0 50 30 A9.5 9.5 0 1 0 50 11 Z'),
      p('M38 34 H62 L73 64 H65 L59 46 L68 72 H58 V90 H51 V72 H49 V90 H42 V72 H32 L41 46 L35 64 H27 Z'),
    ],
  },
  {
    id: 'accessible-restroom', name: '无障碍卫生间', category: '站内设施',
    paths: [
      p('M44 12 A8.5 8.5 0 1 0 44 29 A8.5 8.5 0 1 0 44 12 Z'),
      p('M37 33 H50 V52 H69 L79 79 L71 83 L63 60 H42 V48 H37 Z'),
      p('M44 52 A21 21 0 1 0 65 76 L58 70 A13 13 0 1 1 44 60 Z'),
    ],
  },
  {
    id: 'baby-care', name: '母婴室', category: '站内设施',
    paths: [
      p('M34 16 A8 8 0 1 0 34 32 A8 8 0 1 0 34 16 Z'),
      p('M24 36 H44 L52 54 H66 V44 A6 6 0 1 1 78 44 V62 H54 V88 H44 V64 H36 V88 H26 V64 H18 Z'),
      p('M70 28 A6 6 0 1 0 70 40 A6 6 0 1 0 70 28 Z'),
    ],
  },
  {
    id: 'tickets', name: '售票', category: '站内设施',
    paths: [
      p('M10 28 H90 V42 A8 8 0 0 0 90 58 V72 H10 V58 A8 8 0 0 0 10 42 Z M62 34 V40 H68 V34 Z M62 47 V53 H68 V47 Z M62 60 V66 H68 V60 Z', 'evenodd'),
    ],
  },
  {
    id: 'gate', name: '检票闸机', category: '站内设施',
    paths: [
      p('M12 36 H34 V86 H12 Z M66 36 H88 V86 H66 Z'),
      p('M36 52 H48 V64 H36 Z M52 52 H64 V64 H52 Z'),
      p('M50 10 L66 28 H56 V44 H44 V28 H34 Z'),
    ],
  },
  {
    id: 'information', name: '服务中心 / 问询', category: '站内设施',
    paths: [
      p('M50 12 A9 9 0 1 0 50 30 A9 9 0 1 0 50 12 Z'),
      p('M38 38 H58 V78 H68 V88 H32 V78 H42 V48 H38 Z'),
    ],
  },
  {
    id: 'lockers', name: '行李寄存', category: '站内设施',
    paths: [
      p('M36 22 H64 V34 H78 A6 6 0 0 1 84 40 V82 A6 6 0 0 1 78 88 H22 A6 6 0 0 1 16 82 V40 A6 6 0 0 1 22 34 H36 Z M44 28 V34 H56 V28 Z M30 42 V80 H36 V42 Z M64 42 V80 H70 V42 Z', 'evenodd'),
    ],
  },
  {
    id: 'waiting-room', name: '候车室', category: '站内设施',
    paths: [
      p('M32 14 A8.5 8.5 0 1 0 32 31 A8.5 8.5 0 1 0 32 14 Z'),
      p('M24 36 H42 V54 H64 A7 7 0 0 1 71 61 V86 H61 V64 H34 A10 10 0 0 1 24 54 Z'),
      p('M16 62 H54 V70 H16 Z M20 70 H28 V86 H20 Z M44 70 H52 V86 H44 Z'),
    ],
  },
  {
    id: 'drinking-water', name: '饮水处', category: '站内设施',
    paths: [
      p('M50 10 C50 10 22 46 22 64 A28 28 0 0 0 78 64 C78 46 50 10 50 10 Z M38 64 A12 12 0 0 0 50 76 V82 A18 18 0 0 1 32 64 Z', 'evenodd'),
    ],
  },
  {
    id: 'wifi', name: 'Wi-Fi', category: '站内设施',
    paths: [
      p('M10 38 A56 56 0 0 1 90 38 L81 47 A44 44 0 0 0 19 47 Z'),
      p('M24 54 A36 36 0 0 1 76 54 L67 63 A24 24 0 0 0 33 63 Z'),
      p('M50 70 A10 10 0 1 0 50 90 A10 10 0 1 0 50 70 Z'),
    ],
  },

  // ══════════════ 换乘与出入口 (10) ══════════════
  {
    id: 'transfer', name: '站内换乘', category: '换乘与出入口',
    paths: [
      p('M12 34 H66 V18 L92 40 L66 62 V46 H12 Z'),
      p('M88 66 H34 V82 L8 60 L34 38 V54 H88 Z'),
    ],
  },
  {
    id: 'exit', name: '出站 / 出口', category: '换乘与出入口',
    paths: [
      p('M14 14 H58 V30 H48 V24 H24 V76 H48 V70 H58 V86 H14 Z'),
      p('M40 42 H68 V28 L92 50 L68 72 V58 H40 Z'),
    ],
  },
  {
    id: 'entrance', name: '进站 / 入口', category: '换乘与出入口',
    paths: [
      p('M42 14 H86 V86 H42 V70 H52 V76 H76 V24 H52 V30 H42 Z'),
      p('M10 42 H38 V28 L62 50 L38 72 V58 H10 Z'),
    ],
  },
  {
    id: 'emergency-exit', name: '紧急出口', category: '换乘与出入口',
    paths: [
      p('M54 12 H88 V88 H62 V78 H78 V22 H54 Z'),
      p('M42 18 A7.5 7.5 0 1 0 42 33 A7.5 7.5 0 1 0 42 18 Z'),
      p('M26 38 L44 36 L58 46 L68 42 L71 50 L54 56 L46 50 L44 62 L58 76 L50 83 L36 68 L28 84 L18 80 L30 56 L33 46 L20 50 L16 42 Z'),
    ],
  },
  {
    id: 'platform-doors', name: '站台屏蔽门', category: '换乘与出入口',
    paths: [
      p('M12 16 H46 V84 H12 Z M54 16 H88 V84 H54 Z M20 26 V54 H38 V26 Z M62 26 V54 H80 V26 Z', 'evenodd'),
      p('M24 66 L36 58 V74 Z M76 66 L64 58 V74 Z'),
    ],
  },
  {
    id: 'footbridge', name: '人行天桥', category: '换乘与出入口',
    paths: [
      p('M10 78 L26 44 H74 L90 78 H78 L66 54 H34 L22 78 Z'),
      p('M50 12 A6.5 6.5 0 1 0 50 25 A6.5 6.5 0 1 0 50 12 Z M44 27 H56 V42 H44 Z'),
    ],
  },
  {
    id: 'underpass', name: '地下通道', category: '换乘与出入口',
    paths: [
      p('M10 34 H28 L42 66 H58 L72 34 H90 V46 H78 L64 78 H36 L22 46 H10 Z'),
      p('M50 20 A6.5 6.5 0 1 0 50 33 A6.5 6.5 0 1 0 50 20 Z M44 35 H56 V56 H44 Z'),
    ],
  },
  {
    id: 'crosswalk', name: '斑马线', category: '换乘与出入口',
    paths: [
      p('M12 76 H24 V88 H12 Z M32 76 H44 V88 H32 Z M56 76 H68 V88 H56 Z M76 76 H88 V88 H76 Z'),
      p('M50 12 A7.5 7.5 0 1 0 50 27 A7.5 7.5 0 1 0 50 12 Z M38 31 H58 L68 48 L60 52 L54 42 L56 54 L66 72 H56 L48 56 L40 72 H30 L40 52 L38 42 L30 50 L24 44 Z'),
    ],
  },
  {
    id: 'screening', name: '安检', category: '换乘与出入口',
    paths: [
      p('M14 14 H86 V86 H76 V24 H24 V86 H14 Z'),
      p('M50 30 A7.5 7.5 0 1 0 50 45 A7.5 7.5 0 1 0 50 30 Z M36 49 H64 V64 H58 V86 H51 V68 H49 V86 H42 V64 H36 Z'),
    ],
  },
  {
    id: 'baggage-drop', name: '行李托运', category: '换乘与出入口',
    paths: [
      p('M36 14 H64 V26 H76 A6 6 0 0 1 82 32 V64 A6 6 0 0 1 76 70 H24 A6 6 0 0 1 18 64 V32 A6 6 0 0 1 24 26 H36 Z M44 20 V26 H56 V20 Z', 'evenodd'),
      p('M10 76 H90 V86 H10 Z'),
    ],
  },

  // ══════════════ 无障碍与优先 (8) ══════════════
  {
    id: 'wheelchair', name: '轮椅无障碍', category: '无障碍与优先',
    paths: [
      p('M44 12 A8.5 8.5 0 1 0 44 29 A8.5 8.5 0 1 0 44 12 Z'),
      p('M37 33 H50 V52 H70 L81 79 L72 83 L64 61 H42 V48 H37 Z'),
      p('M43 51 A21 21 0 1 0 65 77 L58 71 A13 13 0 1 1 43 59 Z'),
    ],
  },
  {
    id: 'tactile-paving', name: '盲道 / 视障辅助', category: '无障碍与优先',
    paths: [
      p('M46 12 A8 8 0 1 0 46 28 A8 8 0 1 0 46 12 Z'),
      p('M36 32 H54 L64 50 L86 86 L80 90 L58 54 L52 44 L54 62 L64 88 H54 L46 66 L38 88 H28 L38 56 V44 L28 54 L22 48 Z'),
    ],
  },
  {
    id: 'hearing-loop', name: '听障感应线圈', category: '无障碍与优先',
    paths: [
      p('M34 36 C34 20 50 12 64 18 C78 24 80 42 70 54 C62 63 60 72 52 78 C44 84 32 80 30 70 H40 C42 74 46 74 50 70 C54 64 56 56 62 48 C68 40 66 28 58 26 C50 24 44 30 44 36 Z'),
      p('M14 78 L78 14 L84 20 L20 84 Z'),
    ],
  },
  {
    id: 'priority-parent', name: '孕妇 / 母婴优先', category: '无障碍与优先',
    paths: [
      p('M46 12 A8.5 8.5 0 1 0 46 29 A8.5 8.5 0 1 0 46 12 Z'),
      p('M36 33 H54 C64 42 68 54 60 66 H56 V88 H46 V68 H40 V88 H32 V62 Z'),
    ],
  },
  {
    id: 'priority-senior', name: '老年人优先', category: '无障碍与优先',
    paths: [
      p('M54 14 A8 8 0 1 0 54 30 A8 8 0 1 0 54 14 Z'),
      p('M42 32 H58 L66 50 V88 H58 V58 L50 54 L44 88 H34 L40 52 L32 48 L36 38 Z'),
      p('M70 46 A6 6 0 0 1 82 46 V88 H76 V48 A2 2 0 0 0 72 48 V54 H68 Z'),
    ],
  },
  {
    id: 'stroller', name: '婴儿车', category: '无障碍与优先',
    paths: [
      p('M14 26 H28 L38 56 H76 L84 32 H44 L36 18 H14 Z'),
      p('M52 16 A18 18 0 0 1 84 32 H52 Z'),
      p('M38 66 A10 10 0 1 0 38 86 A10 10 0 1 0 38 66 Z M72 66 A10 10 0 1 0 72 86 A10 10 0 1 0 72 66 Z'),
    ],
  },
  {
    id: 'ramp', name: '无障碍坡道', category: '无障碍与优先',
    paths: [
      p('M12 88 L88 52 V88 Z'),
      p('M44 16 A7 7 0 1 0 44 30 A7 7 0 1 0 44 16 Z M38 33 H50 V48 H64 L70 62 L62 64 L57 54 H42 Z'),
      p('M42 46 A14 14 0 1 0 56 64 L51 60 A8 8 0 1 1 42 52 Z'),
    ],
  },
  {
    id: 'braille', name: '盲文提示', category: '无障碍与优先',
    paths: [
      p('M24 22 A8 8 0 1 0 24 38 A8 8 0 1 0 24 22 Z M52 22 A8 8 0 1 0 52 38 A8 8 0 1 0 52 22 Z M78 22 A8 8 0 1 0 78 38 A8 8 0 1 0 78 22 Z'),
      p('M24 46 A8 8 0 1 0 24 62 A8 8 0 1 0 24 46 Z M52 46 A8 8 0 1 0 52 62 A8 8 0 1 0 52 46 Z'),
      p('M24 70 A8 8 0 1 0 24 86 A8 8 0 1 0 24 70 Z M78 70 A8 8 0 1 0 78 86 A8 8 0 1 0 78 70 Z'),
    ],
  },

  // ══════════════ 安全警示与禁令 (14) ══════════════
  {
    id: 'no-smoking', name: '禁止吸烟', category: '安全警示与禁令',
    paths: [
      p('M50 6 A44 44 0 1 0 50 94 A44 44 0 1 0 50 6 Z M50 16 A34 34 0 0 1 77 70 L30 23 A34 34 0 0 1 50 16 Z M23 30 L70 77 A34 34 0 0 1 23 30 Z', 'evenodd'),
      p('M22 52 H66 V62 H22 Z M70 52 H78 V62 H70 Z M70 30 C76 34 76 42 72 48 H66 C70 43 70 38 66 35 Z'),
    ],
  },
  {
    id: 'no-food', name: '禁止饮食', category: '安全警示与禁令',
    paths: [
      p('M50 6 A44 44 0 1 0 50 94 A44 44 0 1 0 50 6 Z M50 16 A34 34 0 0 1 77 70 L30 23 A34 34 0 0 1 50 16 Z M23 30 L70 77 A34 34 0 0 1 23 30 Z', 'evenodd'),
      p('M26 48 H56 A15 10 0 0 0 26 48 Z M26 54 H56 V60 H26 Z M62 34 H76 L73 66 H65 Z'),
    ],
  },
  {
    id: 'no-camera', name: '禁止拍照', category: '安全警示与禁令',
    paths: [
      p('M50 6 A44 44 0 1 0 50 94 A44 44 0 1 0 50 6 Z M50 16 A34 34 0 0 1 77 70 L30 23 A34 34 0 0 1 50 16 Z M23 30 L70 77 A34 34 0 0 1 23 30 Z', 'evenodd'),
      p('M38 34 H62 L66 40 H74 V66 H26 V40 H34 Z M50 44 A9 9 0 1 0 50 62 A9 9 0 1 0 50 44 Z', 'evenodd'),
    ],
  },
  {
    id: 'no-entry', name: '禁止通行', category: '安全警示与禁令',
    paths: [
      p('M50 6 A44 44 0 1 0 50 94 A44 44 0 1 0 50 6 Z M20 42 V58 H80 V42 Z', 'evenodd'),
    ],
  },
  {
    id: 'no-pets', name: '禁止携带宠物', category: '安全警示与禁令',
    paths: [
      p('M50 6 A44 44 0 1 0 50 94 A44 44 0 1 0 50 6 Z M50 16 A34 34 0 0 1 77 70 L30 23 A34 34 0 0 1 50 16 Z M23 30 L70 77 A34 34 0 0 1 23 30 Z', 'evenodd'),
      p('M32 46 H58 L66 36 L74 40 L68 52 V68 H61 V58 H39 V68 H32 Z'),
    ],
  },
  {
    id: 'no-leaning', name: '禁止倚靠', category: '安全警示与禁令',
    paths: [
      p('M50 6 A44 44 0 1 0 50 94 A44 44 0 1 0 50 6 Z M50 16 A34 34 0 0 1 77 70 L30 23 A34 34 0 0 1 50 16 Z M23 30 L70 77 A34 34 0 0 1 23 30 Z', 'evenodd'),
      p('M66 24 H74 V76 H66 Z M46 28 A6 6 0 1 0 46 40 A6 6 0 1 0 46 28 Z M44 43 L62 52 L58 60 L48 55 L42 74 H34 Z'),
    ],
  },
  {
    id: 'watch-step', name: '注意台阶', category: '安全警示与禁令',
    paths: [
      p('M10 88 V70 H42 V52 H72 V34 H90 V88 Z'),
      p('M38 14 A7 7 0 1 0 38 28 A7 7 0 1 0 38 14 Z M28 31 H46 L56 44 L48 48 L42 40 L38 56 L26 68 L20 62 L30 50 L32 39 Z'),
    ],
  },
  {
    id: 'mind-gap', name: '注意间隙', category: '安全警示与禁令',
    paths: [
      p('M50 10 L92 86 H8 Z M50 28 L22 78 H78 Z', 'evenodd'),
      p('M45 42 H55 V62 H45 Z M45 67 H55 V75 H45 Z'),
    ],
  },
  {
    id: 'pinch', name: '小心夹手', category: '安全警示与禁令',
    paths: [
      p('M10 14 H34 V86 H10 Z M66 14 H90 V86 H66 Z'),
      p('M38 36 H62 V46 H38 Z M38 52 H62 V62 H38 Z M44 26 L36 50 L44 74 L56 74 L64 50 L56 26 Z'),
    ],
  },
  {
    id: 'electrical', name: '高压危险', category: '安全警示与禁令',
    paths: [
      p('M58 8 L22 54 H48 L38 92 L78 44 H52 Z'),
    ],
  },
  {
    id: 'extinguisher', name: '灭火器', category: '安全警示与禁令',
    paths: [
      p('M42 12 H66 V20 H56 V28 H64 A12 12 0 0 1 76 40 V86 A4 4 0 0 1 72 90 H36 A4 4 0 0 1 32 86 V40 A12 12 0 0 1 44 28 H48 V20 H42 Z M20 26 L36 22 V32 L20 38 Z'),
    ],
  },
  {
    id: 'aed', name: '急救 AED', category: '安全警示与禁令',
    paths: [
      p('M50 86 C50 86 12 62 12 36 A20 20 0 0 1 50 26 A20 20 0 0 1 88 36 C88 62 50 86 50 86 Z M54 28 L38 52 H50 L44 72 L64 46 H51 Z', 'evenodd'),
    ],
  },
  {
    id: 'cctv', name: '监控区域', category: '安全警示与禁令',
    paths: [
      p('M14 36 L68 18 L82 48 L36 64 L24 52 Z M10 58 H22 V78 H34 V86 H10 Z M78 52 L90 48 L86 60 L76 62 Z'),
    ],
  },
  {
    id: 'emergency-phone', name: '紧急电话', category: '安全警示与禁令',
    paths: [
      p('M26 14 L40 28 L32 38 C38 50 50 62 62 68 L72 60 L86 74 L76 86 C64 90 42 78 28 64 C14 50 10 30 16 20 Z'),
      p('M58 14 H70 V26 H82 V38 H70 V50 H58 V38 H46 V26 H58 Z'),
    ],
  },

  // ══════════════ 其他设施 (8) ══════════════
  {
    id: 'shop', name: '购物', category: '其他设施',
    paths: [
      p('M20 32 H80 L86 88 H14 Z M36 32 V24 A14 14 0 0 1 64 24 V32 H56 V24 A6 6 0 0 0 44 24 V32 Z'),
    ],
  },
  {
    id: 'help', name: '求助', category: '其他设施',
    paths: [
      p('M50 8 A42 42 0 1 0 50 92 A42 42 0 1 0 50 8 Z M46 68 H54 V76 H46 Z M46 58 V54 C46 46 58 46 58 36 C58 30 54 27 49 27 C44 27 40 30 39 36 H31 C32 25 40 19 50 19 C60 19 67 26 67 36 C67 47 54 49 54 56 V58 Z', 'evenodd'),
    ],
  },
  {
    id: 'viewpoint', name: '观景', category: '其他设施',
    paths: [
      p('M50 24 C24 24 8 50 8 50 C8 50 24 76 50 76 C76 76 92 50 92 50 C92 50 76 24 50 24 Z M50 36 A14 14 0 1 1 50 64 A14 14 0 1 1 50 36 Z', 'evenodd'),
      p('M50 43 A7 7 0 1 0 50 57 A7 7 0 1 0 50 43 Z'),
    ],
  },
  {
    id: 'directions', name: '指路', category: '其他设施',
    paths: [
      p('M46 10 H54 V90 H46 Z'),
      p('M18 20 H76 L88 32 L76 44 H18 Z'),
      p('M82 50 H24 L12 62 L24 74 H82 Z'),
    ],
  },
  {
    id: 'first-aid', name: '医疗救护', category: '其他设施',
    paths: [
      p('M38 14 H62 V38 H86 V62 H62 V86 H38 V62 H14 V38 H38 Z'),
    ],
  },
  {
    id: 'announcement', name: '广播', category: '其他设施',
    paths: [
      p('M14 38 H34 L62 18 V82 L34 62 H14 Z'),
      p('M70 34 A22 22 0 0 1 70 66 L64 60 A14 14 0 0 0 64 40 Z M78 24 A34 34 0 0 1 78 76 L72 70 A26 26 0 0 0 72 30 Z'),
    ],
  },
  {
    id: 'lighting', name: '照明', category: '其他设施',
    paths: [
      p('M50 12 A24 24 0 0 0 34 54 V66 H66 V54 A24 24 0 0 0 50 12 Z M38 72 H62 V80 H38 Z M42 84 H58 V90 H42 Z'),
    ],
  },
  {
    id: 'facility', name: '设施', category: '其他设施',
    paths: [
      p('M14 14 H44 V44 H14 Z M56 14 H86 V44 H56 Z M14 56 H44 V86 H14 Z M56 56 H86 V86 H56 Z'),
    ],
  },

  // ══════════════ 国标 GB 5768.2 道路与服务区专用符号 (16) ══════════════
  {
    id: 'gb-expressway-icon', name: '高速公路标志符号', category: '国标道路',
    paths: [
      p('M12 40 H88 V52 H12 Z'),
      p('M34 14 H46 L42 36 H22 Z M54 14 H66 L78 36 H58 Z'),
      p('M18 56 H46 L42 90 H8 Z M54 56 H82 L92 90 H58 Z'),
    ],
  },
  {
    id: 'gb-fuel', name: '加油站', category: '国标道路',
    paths: [
      p('M18 14 H58 A6 6 0 0 1 64 20 V82 H70 V88 H12 V82 H18 V20 A6 6 0 0 1 18 14 Z M26 24 V48 H56 V24 Z', 'evenodd'),
      p('M64 32 H72 A6 6 0 0 1 78 38 V64 A4 4 0 0 0 86 64 V34 L76 22 L81 17 L93 30 V64 A11 11 0 0 1 71 64 V40 H64 Z'),
    ],
  },
  {
    id: 'gb-ev-charge', name: '充电站', category: '国标道路',
    paths: [
      p('M16 14 H58 A6 6 0 0 1 64 20 V82 H70 V88 H10 V82 H16 V20 A6 6 0 0 1 16 14 Z M41 24 L26 52 H38 L34 72 L52 44 H40 Z', 'evenodd'),
      p('M64 36 H74 V62 A5 5 0 0 0 84 62 V40 H79 V28 H83 V20 H87 V28 H91 V20 H95 V28 H98 V40 H92 V62 A13 13 0 0 1 66 62 V44 H64 Z'),
    ],
  },
  {
    id: 'gb-restaurant', name: '餐饮服务', category: '国标道路',
    paths: [
      p('M24 12 H30 V36 H34 V12 H40 V36 H44 V12 H50 V40 C50 48 44 53 40 54 V88 H34 V54 C30 53 24 48 24 40 Z'),
      p('M62 12 C74 12 80 24 80 42 V54 H72 V88 H62 Z'),
    ],
  },
  {
    id: 'gb-repair', name: '汽车维修', category: '国标道路',
    paths: [
      p('M76 14 C64 10 52 18 52 30 C52 34 53 38 55 41 L20 76 A8 8 0 0 0 31 87 L66 52 C69 54 73 55 77 55 C89 55 96 42 92 30 L80 42 L68 30 Z'),
    ],
  },
  {
    id: 'gb-scenic', name: '旅游风景区', category: '国标道路',
    paths: [
      p('M10 84 L38 30 L56 60 L68 42 L90 84 Z'),
      p('M70 16 A10 10 0 1 0 70 36 A10 10 0 1 0 70 16 Z'),
    ],
  },
  {
    id: 'gb-hotel', name: '住宿 / 宾馆', category: '国标道路',
    paths: [
      p('M10 26 H18 V56 H82 V40 H90 V80 H82 V68 H18 V80 H10 Z'),
      p('M30 34 A9 9 0 1 0 30 52 A9 9 0 1 0 30 34 Z M44 38 H76 A6 6 0 0 1 82 44 V54 H44 Z'),
    ],
  },
  {
    id: 'gb-crossroad', name: '十字交叉', category: '国标道路',
    paths: [
      p('M40 12 H60 V40 H88 V60 H60 V88 H40 V60 H12 V40 H40 Z'),
    ],
  },
  {
    id: 'gb-t-junction', name: 'T形交叉', category: '国标道路',
    paths: [
      p('M12 22 H88 V42 H60 V88 H40 V42 H12 Z'),
    ],
  },
  {
    id: 'gb-sharp-left', name: '向左急弯', category: '国标道路',
    paths: [
      p('M66 90 V42 C66 36 62 32 56 32 H38 V46 L14 24 L38 4 V18 H58 C74 18 84 28 84 44 V90 Z'),
    ],
  },
  {
    id: 'gb-sharp-right', name: '向右急弯', category: '国标道路',
    paths: [
      p('M34 90 V42 C34 36 38 32 44 32 H62 V46 L86 24 L62 4 V18 H42 C26 18 16 28 16 44 V90 Z'),
    ],
  },
  {
    id: 'gb-winding', name: '连续弯路', category: '国标道路',
    paths: [
      p('M34 92 L58 64 L32 42 L54 22 L44 14 L74 8 L66 36 L58 28 L46 42 L72 64 L48 92 Z'),
    ],
  },
  {
    id: 'gb-traffic-light', name: '注意信号灯', category: '国标道路',
    paths: [
      p('M34 8 H66 A8 8 0 0 1 74 16 V84 A8 8 0 0 1 66 92 H34 A8 8 0 0 1 26 84 V16 A8 8 0 0 1 34 8 Z M50 18 A9 9 0 1 0 50 36 A9 9 0 1 0 50 18 Z M50 41 A9 9 0 1 0 50 59 A9 9 0 1 0 50 41 Z M50 64 A9 9 0 1 0 50 82 A9 9 0 1 0 50 64 Z', 'evenodd'),
    ],
  },
  {
    id: 'gb-roadwork', name: '道路施工', category: '国标道路',
    paths: [
      p('M46 14 A8 8 0 1 0 46 30 A8 8 0 1 0 46 14 Z'),
      p('M34 34 H54 L66 50 L86 78 L80 83 L60 56 L52 48 L48 64 L58 88 H48 L40 68 L30 88 H20 L32 54 L34 44 L22 54 L16 48 Z'),
      p('M56 88 L72 68 L88 88 Z'),
    ],
  },
  {
    id: 'gb-horn', name: '喇叭 / 鸣笛', category: '国标道路',
    paths: [
      p('M14 54 C14 44 22 38 34 38 L78 24 V74 L34 60 C22 60 14 60 14 54 Z M26 58 C26 70 40 76 52 70 V63 C44 67 34 65 34 58 Z'),
    ],
  },
  {
    id: 'gb-steep-slope', name: '陡坡', category: '国标道路',
    paths: [
      p('M10 86 L90 48 V86 Z'),
      p('M34 52 L60 39 L66 47 L72 52 L42 66 Z M40 66 A6 6 0 1 0 40 78 A6 6 0 1 0 40 66 Z M66 53 A6 6 0 1 0 66 65 A6 6 0 1 0 66 53 Z'),
    ],
  },
  {
    id: 'gb-indoor-parking', name: '室内停车场', category: '国标道路',
    paths: [
      p('M10 34 L50 10 L90 34 L84 43 L50 22 L16 43 Z'),
      p('M26 38 H58 C71 38 79 46 79 58 C79 70 71 78 58 78 H42 V92 H26 Z M42 50 V66 H56 C61 66 64 63 64 58 C64 53 61 50 56 50 Z', 'evenodd'),
    ],
  },
  {
    id: 'gb-bus-bay', name: '港湾式停靠站', category: '国标道路',
    paths: [
      p('M24 10 H36 V90 H24 Z'),
      p('M52 10 H64 V24 L82 40 V60 L64 76 V90 H52 V71 L70 55 V45 L52 29 Z'),
    ],
  },
  {
    id: 'gb-tunnel', name: '隧道', category: '国标道路',
    paths: [
      p('M10 88 V34 C10 20 28 12 50 12 C72 12 90 20 90 34 V88 H74 V56 A24 24 0 0 0 26 56 V88 Z'),
      p('M38 64 H62 L66 88 H34 Z', 'nonzero', 0.35),
    ],
  },
  {
    id: 'gb-car-wash', name: '洗车 / 保养', category: '国标道路',
    paths: [
      p('M26 12 H74 V18 H26 Z M30 22 L26 32 M42 22 L40 32 M58 22 L60 32 M70 22 L74 32', 'nonzero'),
      p('M30 22 H35 V31 H30 Z M43 22 H48 V31 H43 Z M56 22 H61 V31 H56 Z M69 22 H74 V31 H69 Z'),
      p('M22 38 H78 L86 58 V80 H77 V88 A5 5 0 0 1 67 88 V80 H33 V88 A5 5 0 0 1 23 88 V80 H14 V58 Z M28 45 L23 57 H77 L72 45 Z M27 64 A4.5 4.5 0 1 0 27 73 A4.5 4.5 0 1 0 27 64 Z M73 64 A4.5 4.5 0 1 0 73 73 A4.5 4.5 0 1 0 73 64 Z', 'evenodd'),
    ],
  },
  {
    id: 'gb-emergency-bay', name: '紧急停车带', category: '国标道路',
    paths: [
      p('M20 10 H32 V90 H20 Z'),
      p('M48 10 H60 V26 L80 40 V60 L60 74 V90 H48 V68 L68 55 V45 L48 32 Z'),
      p('M42 40 H62 V60 H42 Z', 'nonzero', 0.4),
    ],
  },
  {
    id: 'gb-slippery', name: '易滑路面', category: '国标道路',
    paths: [
      p('M28 16 H72 L80 34 V54 H72 V62 A4 4 0 0 1 64 62 V54 H36 V62 A4 4 0 0 1 28 62 V54 H20 V34 Z M33 22 L28 33 H72 L67 22 Z', 'evenodd'),
      p('M24 68 C16 74 34 80 22 90 H32 C44 80 26 74 34 68 Z M62 68 C54 74 72 80 60 90 H70 C82 80 64 74 72 68 Z'),
    ],
  },
  {
    id: 'gb-falling-rocks', name: '注意落石', category: '国标道路',
    paths: [
      p('M10 14 H36 L58 88 H10 Z'),
      p('M52 24 L64 20 L68 32 L56 36 Z M66 44 L80 40 L84 54 L70 58 Z M60 66 L74 64 L78 78 L62 80 Z M82 72 L92 74 L88 86 L78 84 Z'),
    ],
  },
  {
    id: 'gb-crosswind', name: '注意横风', category: '国标道路',
    paths: [
      p('M22 14 H30 V90 H22 Z'),
      p('M30 22 L88 30 L84 48 L30 44 Z M46 25 V45 H54 V26 Z M66 28 V47 H74 V29 Z', 'evenodd'),
    ],
  },
  {
    id: 'gb-railway', name: '铁路道口', category: '国标道路',
    paths: [
      p('M14 24 H22 V78 H14 Z M32 24 H40 V78 H32 Z M50 24 H58 V78 H50 Z M68 24 H76 V78 H68 Z M84 24 H90 V78 H84 Z'),
      p('M10 38 H92 V46 H10 Z M10 60 H92 V68 H10 Z'),
    ],
  },
  {
    id: 'gb-two-way', name: '双向交通', category: '国标道路',
    paths: [
      p('M32 10 L52 34 H39 V90 H25 V34 H12 Z'),
      p('M68 90 L88 66 H75 V10 H61 V66 H48 Z'),
    ],
  },
  {
    id: 'gb-narrow-road', name: '两侧变窄', category: '国标道路',
    paths: [
      p('M18 90 V58 L32 38 V10 H44 V42 L30 62 V90 Z'),
      p('M82 90 V58 L68 38 V10 H56 V42 L70 62 V90 Z'),
    ],
  },
  {
    id: 'gb-bump', name: '路面不平 / 驼峰', category: '国标道路',
    paths: [
      p('M8 76 H92 V86 H8 Z'),
      p('M10 72 C22 72 24 44 36 44 C48 44 48 66 54 66 C60 66 60 44 72 44 C84 44 84 72 90 72 V76 H10 Z'),
    ],
  },
  {
    id: 'gb-children', name: '注意儿童', category: '国标道路',
    paths: [
      p('M36 16 A8 8 0 1 0 36 32 A8 8 0 1 0 36 16 Z M24 36 H46 L54 52 L46 56 L42 46 L44 62 L52 86 H42 L36 66 L28 86 H18 L28 58 V46 L18 54 L14 48 Z'),
      p('M70 26 A7 7 0 1 0 70 40 A7 7 0 1 0 70 26 Z M60 44 H78 L86 58 L80 62 L75 52 L76 66 L84 86 H74 L69 68 L62 86 H54 L62 62 V52 L54 58 L50 52 Z'),
    ],
  },
  {
    id: 'gb-animals', name: '注意动物', category: '国标道路',
    paths: [
      p('M20 42 H60 L72 26 L84 22 L86 28 L76 34 L72 48 V84 H64 V60 H34 V84 H26 V58 L16 64 L12 58 Z'),
      p('M66 14 L72 26 L78 14 L74 26 Z'),
    ],
  },
  {
    id: 'gb-roundabout-warn', name: '环形交叉警告', category: '国标道路',
    paths: [
      p('M50 12 A38 38 0 0 1 86 40 L74 44 A26 26 0 0 0 50 24 V34 L34 18 L50 4 Z'),
      p('M86 58 A38 38 0 0 1 36 86 L42 74 A26 26 0 0 0 74 56 L66 52 L84 44 L92 62 Z'),
      p('M24 80 A38 38 0 0 1 20 26 L30 34 A26 26 0 0 0 32 70 L40 66 L32 86 L16 78 Z'),
    ],
  },
  {
    id: 'gb-hospital', name: '医院 / 医疗急救', category: '国标道路',
    paths: [
      p('M42 10 H58 V24 H72 V40 H58 V54 H42 V40 H28 V24 H42 Z'),
      p('M14 60 H86 V70 H14 Z M20 74 H80 V88 H20 Z'),
    ],
  },
  {
    id: 'gb-camping', name: '露营地', category: '国标道路',
    paths: [
      p('M50 14 L90 86 H10 Z M50 48 L36 86 H64 Z', 'evenodd'),
    ],
  },
  {
    id: 'gb-hiking', name: '徒步游览', category: '国标道路',
    paths: [
      p('M52 12 A8 8 0 1 0 52 28 A8 8 0 1 0 52 12 Z'),
      p('M38 32 H58 L68 50 L62 55 L56 44 L54 60 L66 88 H56 L47 64 L36 88 H26 L40 56 V44 L28 54 L22 48 Z'),
      p('M26 32 H36 V54 H26 Z M72 42 H78 V88 H72 Z'),
    ],
  },
  ...gbPictograms,
  ...transitPictograms,
]

export const pictogramsById = new Map(pictograms.map((entry) => [entry.id, entry]))

export function findPictograms(query: string) {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return pictograms
  return pictograms.filter((icon) =>
    words.every((word) => (icon.id + ' ' + icon.name + ' ' + icon.category).toLowerCase().includes(word)),
  )
}
