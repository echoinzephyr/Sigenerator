/** On-screen sRGB approximations of the sign color roles in §4.3 and Tables 1–2. */
export const GB_COLORS = {
  green: '#006B44', blue: '#005BAC', yellow: '#F5C400', red: '#C8102E',
  brown: '#6B4226', orange: '#ED6C00', white: '#FFFFFF', black: '#171717',
  gray: '#7E848E', fluorescentPink: '#FF86AA', fluorescentYellowGreen: '#C8E900',
} as const

export const GB_CATEGORIES = [
  { id: 'warning', name: '警告', prefix: '警', chapter: 7 },
  { id: 'prohibition', name: '禁令', prefix: '禁', chapter: 5 },
  { id: 'mandatory', name: '指示', prefix: '示', chapter: 6 },
  { id: 'road-guide', name: '一般道路指路', prefix: '路', chapter: 8 },
  { id: 'expressway', name: '高速与快速路', prefix: '高', chapter: 9 },
  { id: 'tourism', name: '旅游区', prefix: '旅', chapter: 10 },
  { id: 'auxiliary', name: '辅助', prefix: '辅', chapter: 12 },
  { id: 'notice', name: '告示', prefix: '告', chapter: 11 },
] as const

export type GbCategory = (typeof GB_CATEGORIES)[number]['id']

export const GB_SPEED_IDS = ['under40', '40-70', '71-99', '100-120'] as const
export type GbSpeed = (typeof GB_SPEED_IDS)[number]

// Millimeters. Table 3 gives a range for h. Tables 7 and 8 give separate
// general values for circular and triangular signs.
export const GB_SPEED_SPECS = {
  under40: { label: '<40', h: 300, hRange: [250, 300], diameter: 600, circleEdge: 60, slash: 45, circleMargin: 4, triangleSide: 700, triangleEdge: 50, triangleMargin: 4, triangleRadius: 30 },
  '40-70': { label: '40–70', h: 400, hRange: [350, 500], diameter: 800, circleEdge: 80, slash: 60, circleMargin: 6, triangleSide: 900, triangleEdge: 65, triangleMargin: 6, triangleRadius: 40 },
  '71-99': { label: '71–99', h: 500, hRange: [500, 600], diameter: 1000, circleEdge: 100, slash: 75, circleMargin: 8, triangleSide: 1100, triangleEdge: 80, triangleMargin: 8, triangleRadius: 50 },
  '100-120': { label: '100–120', h: 600, hRange: [600, 700], diameter: 1200, circleEdge: 120, slash: 90, circleMargin: 10, triangleSide: 1300, triangleEdge: 90, triangleMargin: 10, triangleRadius: 60 },
} as const satisfies Record<GbSpeed, object>

export function gbSpeedTier(speed: number): GbSpeed {
  if (speed < 40) return 'under40'
  if (speed <= 70) return '40-70'
  if (speed < 100) return '71-99'
  return '100-120'
}

const round = (value: number) => Math.round(value * 100) / 100

/** Conservative character advances for sizing the board before fonts load. */
export function gbTextWidth(value: string, height: number) {
  const characters = Array.from(value)
  return characters.reduce((width, character, index) => {
    const advance = /[^\u0000-\u00ff]/u.test(character) ? 1 : /[MW@%]/.test(character) ? .95 : /[ilI1.,: ]/.test(character) ? .36 : .7
    return width + height * (advance + (index ? .1 : 0))
  }, 0)
}

/** §4.5, §4.6 and Figure 3. The defaults select one layout within the standard's ranges. */
export function computeGbBoardMetrics(
  speed: GbSpeed | number,
  contentRows: number | readonly string[],
  options: { reducedText?: boolean; minWidth?: number; minHeight?: number } = {},
) {
  const spec = GB_SPEED_SPECS[typeof speed === 'number' ? gbSpeedTier(speed) : speed]
  const h = options.reducedText ? Math.max(100, spec.h / 2) : spec.h
  const latinHeight = h / 2
  const digitHeight = h
  const c = h * .1
  const b = h * .1
  const R = h * .4
  const clearance = h * .5
  const rowGap = h * .4
  const inset = b + c + clearance
  const rows = typeof contentRows === 'number'
    ? Math.max(1, Math.floor(Number.isFinite(contentRows) ? contentRows : 1))
    : Math.max(1, contentRows.length)
  const contentWidth = typeof contentRows === 'number' ? 4 * h : Math.max(4 * h, ...contentRows.map((row) => gbTextWidth(row, h)))
  const widthMm = Math.ceil(Math.max(options.minWidth ?? 0, contentWidth + 2 * inset))
  const heightMm = Math.ceil(Math.max(options.minHeight ?? 0, rows * h + (rows - 1) * rowGap + 2 * inset))
  const svgPerMm = Math.min(1, 960 / Math.max(widthMm, heightMm))
  return {
    spec, h, latinHeight, digitHeight, c, b, R, clearance, rowGap, inset, widthMm, heightMm, svgPerMm,
    width: round(widthMm * svgPerMm), height: round(heightMm * svgPerMm),
  }
}
