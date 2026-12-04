/** 7×7 rectangles adapted from Mishang Urban Construction, PatternSpecialDrawable.java (LGPL-3.0). */
export type PixelRect = readonly [left: number, top: number, right: number, bottom: number]
type Pattern = { name: string; aliases: string[]; rectangles: readonly PixelRect[] }

const left: PixelRect[] = [[0,3,7,4], [2,1,3,3], [1,2,2,3], [1,4,2,5], [2,4,3,6]]
const up: PixelRect[] = [[3,0,4,7], [2,1,3,2], [1,2,3,3], [4,1,5,2], [4,2,6,3]]
const northwest: PixelRect[] = [[1,1,2,5], [2,1,5,2], [2,2,3,3], [3,3,4,4], [4,4,5,5], [5,5,6,6], [6,6,7,7]]
const ring: PixelRect[] = [[2,0,5,1], [2,6,5,7], [0,2,1,5], [6,2,7,5], [1,1,2,2], [5,1,6,2], [1,5,2,6], [5,5,6,6]]
const uTurn: PixelRect[] = [[3,0,6,1], [6,1,7,6], [2,1,3,7], [0,4,1,5], [1,5,2,6], [4,4,5,5], [3,5,4,6]]
const diagonal: PixelRect[] = [[2,2,3,3], [3,3,4,4], [4,4,5,5]]
const cross: PixelRect[] = [[1,1,2,2], ...diagonal, [5,5,6,6], [4,2,5,3], [5,1,6,2], [2,4,3,5], [1,5,2,6]]

const flipX = (shape: PixelRect[]): PixelRect[] => shape.map(([x,y,r,b]) => [7-r,y,7-x,b])
const flipY = (shape: PixelRect[]): PixelRect[] => shape.map(([x,y,r,b]) => [x,7-b,r,7-y])
const transpose = (shape: PixelRect[]): PixelRect[] => shape.map(([x,y,r,b]) => [y,x,b,r])
const turn: PixelRect[] = [[3,2,4,7], [1,2,3,3], [0,2,1,3], [1,1,2,2], [1,3,2,4]]
const thin: PixelRect[] = [[0,3,7,4], [1,2,2,3], [1,4,2,5]]
const diamond: PixelRect[] = [[3,1,4,6], [2,2,5,5], [1,3,6,4]]
const band = (width: number): PixelRect[] => [[3-width,3-width,4+width,4+width]]
const double = [...left, ...flipX(left)]

function pattern(name: string, rectangles: PixelRect[], ...aliases: string[]): Pattern {
  return { name, aliases, rectangles }
}

export const patterns = [
  pattern('arrow-left', left, 'al'),
  pattern('arrow-right', flipX(left), 'ar'),
  pattern('arrow-up', up, 'arrow-top', 'au', 'at'),
  pattern('arrow-down', flipY(up), 'arrow-bottom', 'ad', 'ab'),
  pattern('arrow-left-up', northwest, 'arrow-left-top', 'alu', 'alt'),
  pattern('arrow-right-up', flipX(northwest), 'arrow-right-top', 'aru', 'art'),
  pattern('arrow-left-down', flipY(northwest), 'arrow-left-bottom', 'ald', 'alb'),
  pattern('arrow-right-down', flipY(flipX(northwest)), 'arrow-right-bottom', 'ard', 'arb'),
  pattern('circle-medium', ring, 'medium-circle', 'circle', 'o'),
  pattern('ban', [...ring, ...diagonal]),
  pattern('u-turn-left-down', uTurn, 'u-turn-left-bottom', 'uld', 'ulb'),
  pattern('u-turn-right-down', flipX(uTurn), 'u-turn-right-bottom', 'urd', 'urb'),
  pattern('u-turn-left-up', flipY(uTurn), 'u-turn-left-top', 'ulu', 'ult'),
  pattern('u-turn-right-up', flipY(flipX(uTurn)), 'u-turn-right-top', 'uru', 'urt'),
  pattern('cross-medium', cross, 'medium-cross', 'cross', 'x'),
  // Additional shapes from the application’s legacy catalog and block-sign components.
  pattern('arrow-left-thin', thin),
  pattern('arrow-right-thin', flipX(thin)),
  pattern('arrow-up-thin', transpose(thin)),
  pattern('arrow-down-thin', flipY(transpose(thin))),
  pattern('arrow-left-turn-up', flipY(transpose(turn))),
  pattern('arrow-right-turn-up', flipX(flipY(transpose(turn)))),
  pattern('arrow-left-turn-down', transpose(turn)),
  pattern('arrow-right-turn-down', flipX(transpose(turn))),
  pattern('arrow-left-right', double, 'alr'),
  pattern('arrow-up-down', transpose(double), 'aud'),
  pattern('circle-small', [[2,1,5,2],[2,5,5,6],[1,2,2,5],[5,2,6,5]], 'small-circle'),
  pattern('cross-small', [[2,2,3,3],[4,2,5,3],[3,3,4,4],[2,4,3,5],[4,4,5,5]], 'small-cross'),
  pattern('cross-large', [...cross,[0,0,1,1],[6,6,7,7],[6,0,7,1],[0,6,1,7]], 'large-cross'),
  pattern('square-small', band(1), 'small-square'),
  pattern('square-medium', band(2), 'square'),
  pattern('square-large', band(3), 'large-square'),
  pattern('square-slant-small', [[3,2,4,5],[2,3,5,4]], 'small-slant-square'),
  pattern('square-slant-medium', diamond, 'slant-square'),
  pattern('square-slant-large', [...diamond,[3,0,4,7],[2,1,5,6],[1,2,6,5],[0,3,7,4]], 'large-slant-square'),
  pattern('arrow-straight-left', [...up, ...turn]),
  pattern('arrow-straight-right', [...up, ...flipX(turn)]),
  pattern('arrow-three-way', [...up, ...double]),
  pattern('arrow-merge-left', [...up, ...flipY(northwest)]),
  pattern('arrow-merge-right', [...up, ...flipX(flipY(northwest))]),
  pattern('check', [[1,3,2,4],[2,4,3,5],[3,3,4,4],[4,2,5,3],[5,1,6,2]]),
]

const lookup = new Map(patterns.flatMap((entry) => [entry.name, ...entry.aliases].map((key) => [key, entry] as const)))
export function resolvePattern(input: string) {
  return lookup.get(input.trim().toLowerCase())
}
