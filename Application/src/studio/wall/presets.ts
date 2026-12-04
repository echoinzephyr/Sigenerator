import { findLine } from '../data/stationDatabase'
import { block, createWallSign, type MainSignBlock, type TransitSystem, type WallSignDoc } from '../types/studio'

const text = (cn: string, en: string) => block({ type: 'text', layout: '1cn-1en', cn, en, align: 'center' })
const facility = (symbolId: string) => block({ type: 'facility', symbolId, frame: 'square' })

interface WallSignPreset {
  id: string
  name: string
  system: TransitSystem
  spec: WallSignDoc['spec']
  color: string
  direction: WallSignDoc['topArrow']
  build: () => { middleBlocks: MainSignBlock[]; bottomBlocks: MainSignBlock[] }
}

export const wallSignPresets: WallSignPreset[] = [
  {
    id: 'wall-sh-transfer', name: '上海 · 龙阳路换乘墙面信息带', system: 'shanghai', spec: 'sh-db-strip', color: '#00687f', direction: 'up-right',
    build: () => ({
      middleBlocks: [block({ type: 'line-badge', variant: 'sh-db-line', ...findLine('shanghai', '磁浮') }),
        text('磁浮列车换乘', 'Transfer to Maglev'), block({ type: 'transfer-walk', minutes: '3', distance: '180' })],
      bottomBlocks: [facility('sh-maglev'), facility('elevator'), facility('sh-service-center')],
    }),
  },
  {
    id: 'wall-mtr-lift', name: '港鐵 · 大堂升降機及出口', system: 'mtr', spec: 'short-color', color: '#00204a', direction: 'right',
    build: () => ({
      middleBlocks: [text('升降機往大堂', 'Lift to Concourse'), text('德輔道中', 'Des Voeux Road Central')],
      bottomBlocks: [block({ type: 'exit-badge', style: 'mtr-yellow', code: 'B1' }), facility('elevator'), facility('mtr-accessible-toilet')],
    }),
  },
  {
    id: 'wall-jr-gates', name: 'JR · 改札口与储物柜', system: 'jr', spec: 'short-white', color: '#008c3c', direction: 'left',
    build: () => ({
      middleBlocks: [text('中央改札', 'Central Gate'), text('コインロッカー', 'Coin Lockers')],
      bottomBlocks: [facility('jr-ticket-gate'), facility('jr-fare-adjustment'), facility('jr-coin-locker')],
    }),
  },
  {
    id: 'wall-bj-standard', name: '北京 · 西直门标准墙牌', system: 'beijing', spec: 'tall', color: '#092f52', direction: 'up',
    build: () => ({
      middleBlocks: [block({ type: 'line-badge', variant: 'bj-classic', ...findLine('beijing', '2') }),
        text('西直门', 'Xizhimen')],
      bottomBlocks: [block({ type: 'exit-badge', style: 'bj-box', code: 'A1' }), facility('elevator'), facility('wheelchair')],
    }),
  },
]

export function instantiateWallSignPreset(preset: WallSignPreset): WallSignDoc {
  return {
    ...createWallSign(preset.name, preset.system),
    spec: preset.spec, themeColor: preset.color, topArrow: preset.direction, ...preset.build(),
  }
}
