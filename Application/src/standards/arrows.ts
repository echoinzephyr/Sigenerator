import type { Direction, StandardId } from '../types/document'

export const directionLabels: Record<Direction, string> = {
  up: '直行',
  down: '向下',
  left: '向左',
  right: '向右',
  'up-left': '左上',
  'up-right': '右上',
  'down-left': '左下',
  'down-right': '右下',
  'left-right': '双向左右',
  'up-down': '双向前后',
  'turn-left': '左转',
  'turn-right': '右转',
  'u-turn': '掉头',
  split: '分流',
  merge: '合流',
  roundabout: '环岛',
}

const cardinalRotations: Partial<Record<Direction, number>> = {
  up: 0,
  'up-right': 45,
  right: 90,
  'down-right': 135,
  down: 180,
  'down-left': 225,
  left: 270,
  'up-left': 315,
}

/**
 * Standard-accurate base "up" arrow silhouettes in 0..100 viewBox:
 * - gb5768: GB 5768.2 tapered swallowtail highway arrow (sharp swept barbs + clean shaft)
 * - mtr: Hong Kong MTR classic crisp 45° chamfered wing arrow
 * - shanghai-metro: DB31/T 1104 draft Fig. 7/13, full-height a module
 * - jr: JR East historical sign manual, cardinal and distinct diagonal silhouettes
 * - minecraft: Crisp 7x7 pixel grid arrow
 */
const baseUpPaths: Record<StandardId, string> = {
  gb5768: 'M50 3 L88 45 L79 52 L60 36 L60 96 L40 96 L40 36 L21 52 L12 45 Z',
  'shanghai-metro': 'M50 0 L88 38 V62 L62 36 V100 H38 V36 L12 62 V38 Z',
  mtr: 'M50 5 L92 47 L92 65 L60 33 L60 95 L40 95 L40 33 L8 65 L8 47 Z',
  jr: 'M44 100 V31 L4 74 V52 L50 0 L96 52 V74 L56 31 V100 Z',
  custom: 'M50 6 L90 46 L79 57 L58 36 L58 94 L42 94 L42 36 L21 57 L10 46 Z',
  minecraft: 'M43 0 H57 V14 H71 V29 H86 V43 H57 V100 H43 V43 H14 V29 H29 V14 H43 Z',
}

const jrDiagonal = 'M5 23 L19 10 L92 5 L91 79 L77 95 L78 29 L16 91 L7 82 L68 21 Z'

const specialPaths: Partial<Record<Direction, string>> = {
  'left-right': 'M4 50 L34 20 L34 39 L66 39 L66 20 L96 50 L66 80 L66 61 L34 61 L34 80 Z',
  'up-down': 'M50 4 L20 34 L39 34 L39 66 L20 66 L50 96 L80 66 L61 66 L61 34 L80 34 Z',
  'turn-left': 'M6 34 L40 6 L40 24 L60 24 Q82 24 82 46 L82 95 L62 95 L62 49 Q62 44 56 44 L40 44 L40 62 Z',
  'turn-right': 'M94 34 L60 6 L60 24 L40 24 Q18 24 18 46 L18 95 L38 95 L38 49 Q38 44 44 44 L60 44 L60 62 Z',
  'u-turn': 'M71 95 L71 34 A21 21 0 0 0 29 34 L29 66 L44 66 L20 96 L-2 66 L11 66 L11 34 A39 39 0 0 1 89 34 L89 95 Z',
  split: 'M50 56 L22 28 L22 44 L4 21 L37 8 L37 22 L50 35 L63 22 L63 8 L96 21 L78 44 L78 28 L59 56 L59 96 L41 96 L41 56 Z',
  merge: 'M50 4 L78 34 L60 34 L60 96 L40 96 L40 65 L10 35 L23 22 L40 39 L40 34 L22 34 Z',
  roundabout: 'M52 4 A44 44 0 1 0 92 68 L76 60 A26 26 0 1 1 52 22 L52 38 L82 14 L52 -2 Z',
}

export function resolveArrowGeometry(style: StandardId, direction: Direction): { d: string; rotate?: number } {
  const rotate = cardinalRotations[direction]
  if (rotate !== undefined) {
    if (style === 'jr' && rotate % 90 === 45) return { d: jrDiagonal, rotate: rotate - 45 }
    return { d: baseUpPaths[style] ?? baseUpPaths.custom, rotate }
  }
  return { d: specialPaths[direction] ?? baseUpPaths[style] }
}
