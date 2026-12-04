import { pictogramsById } from '../../assets/pictograms'
import { assetSource, useAssets } from '../../store/assetStore'
import { nodeBase, type SceneNode, type SignDocument } from '../../types/document'
import { parseMcText } from '../../utils/mcTextParser'
import type { Point } from '../../utils/snapEngine'

export function createLayer(doc: SignDocument, spec: string, point?: Point): SceneNode | undefined {
  const [kind, id] = spec.split(':')
  const size = Math.max(24, Math.min(doc.width, doc.height) / 4.5)
  const x = point?.x ?? doc.width / 2
  const y = point?.y ?? doc.height / 2
  const make = (name: string, width = size, height = size) =>
    nodeBase(name, { x: x - width / 2, y: y - height / 2, width, height })

  switch (kind) {
    case 'text':
      return { ...make('文本', size * 3.2, size), type: 'text', content: '新建文本', color: '#ffffff', font: '', fontSize: size * .66, align: 'center', bold: true }
    case 'text-bilingual':
      return { ...make('双语文本', size * 3.8, size * 1.4), type: 'text', content: '人民广场', secondary: 'People’s Square', color: '#ffffff', font: '', fontSize: size * .58, align: 'left', bold: true }
    case 'text-ruby':
      return { ...make('日文振假名', size * 3.8, size * 1.65), type: 'text', content: '東 京', ruby: 'とうきょう', secondary: 'Tōkyō', color: '#141923', font: '', fontSize: size * .62, align: 'center', bold: true }
    case 'arrow':
      return { ...make('方向箭头'), type: 'arrow', direction: 'right', color: '#ffffff', style: doc.standard }
    case 'shape':
      return { ...make('矩形', size * 1.6, size), type: 'shape', kind: 'rect', color: '#3b82f6' }
    case 'badge':
      return { ...make('线路徽章', size * 0.9, size * 0.9), type: 'badge', kind: 'sh-line-block', label: '2', detail: '号线', color: '#171717', background: '#97d700' }
    case 'gb-expressway':
      return { ...make('国家高速编号', size * 1.35, size * 1.5), type: 'badge', kind: 'gb-expressway', label: 'G2', detail: '国家高速', color: '#ffffff', background: '#006b44', accent: '#d6000f' }
    case 'gb-national':
      return { ...make('国道编号', size * 1.6, size * 0.95), type: 'badge', kind: 'gb-national', label: 'G104', color: '#ffffff', background: '#c8102e' }
    case 'gb-provincial':
      return { ...make('省道编号', size * 1.6, size * 0.95), type: 'badge', kind: 'gb-provincial', label: 'S201', color: '#171717', background: '#f5c400' }
    case 'gb-exit':
      return { ...make('高速出口标', size * 1.9, size * 0.65), type: 'badge', kind: 'gb-exit', label: '23', detail: '出口', color: '#ffffff', background: '#006b44' }
    case 'gb-limit':
      return { ...make('限速标志', size * 1.3, size * 1.3), type: 'badge', kind: 'gb-limit', label: '80', color: '#171717', background: '#ffffff', accent: '#d6000f' }
    case 'sh-exit':
      return { ...make('上海地铁出口牌', size * 0.95, size * 0.95), type: 'badge', kind: 'exit-sign', label: '1', color: '#171717', background: '#ffd100' }
    case 'mtr-exit':
      return { ...make('MTR 出口牌', size * 1.05, size * 1.0), type: 'badge', kind: 'mtr-exit', label: 'A1', color: '#171717', background: '#ffd100' }
    case 'jr-code':
      return { ...make('JR 站号框', size * 0.95, size * 1.12), type: 'badge', kind: 'jr-station-code', label: 'JY', detail: '01', color: '#141923', background: '#ffffff', accent: '#9acd32' }
    case 'jr-platform':
      return { ...make('JR 番线牌', size * 1.1, size * 1.5), type: 'badge', kind: 'platform', label: '1', color: '#171717', background: '#9acd32' }
    case 'jr-strip':
      return { ...make('JR 站名色带', Math.min(doc.width * 0.9, 860), size * 1.15), type: 'station-strip', variant: 'jr-band', previous: '有楽町', current: '東京', next: '神田', previousEn: 'Yūrakuchō', nextEn: 'Kanda', lineColor: '#9acd32', accentColor: '#008c3c', color: '#141923', transferColors: [] }
    case 'metro-strip':
      return { ...make('地铁站点进度条', Math.min(doc.width * 0.9, 860), size * 1.15), type: 'station-strip', variant: 'metro', previous: '南京东路', current: '人民广场', next: '南京西路', lineColor: '#97d700', color: '#141923', transferColors: ['#e4002b', '#0094d8'] }
    case 'pattern':
      return { ...make('像素图案'), type: 'mc-pattern', pattern: id || 'arrow-up', color: '#ffffff' }
    case 'texture':
      return { ...make('方块贴图'), type: 'image', source: '/textures/backgrounds/' + id + '.png' }
    case 'pictogram': {
      const item = pictogramsById.get(id)
      if (item) return { ...make(item.name), type: 'pictogram', symbol: item.id, color: '#ffffff', frame: 'none' }
      break
    }
    case 'asset': {
      const asset = useAssets.getState().assets.find((entry) => entry.id === id)
      if (asset) return { ...make(asset.name), type: 'image', source: assetSource(asset) }
      break
    }
  }
}

export function applyMcText(node: Extract<SceneNode, { type: 'text' }>, input: string): SceneNode {
  const parsed = parseMcText(input)
  switch (parsed.type) {
    case 'text': return { ...node, ...parsed }
    case 'shape': return { ...node, ...parsed, kind: 'rect' }
    case 'mc-pattern': return { ...node, ...parsed }
    case 'image': return { ...node, ...parsed }
  }
}
