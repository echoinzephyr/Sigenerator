import { colorSchema, type RichRun } from '../types/document'
import { resolvePattern } from '../standards/minecraft/patterns'

export const minecraftColors: Record<string, string> = {
  black: '#000000', dark_blue: '#0000aa', dark_green: '#00aa00', dark_aqua: '#00aaaa',
  dark_red: '#aa0000', dark_purple: '#aa00aa', gold: '#ffaa00', gray: '#aaaaaa',
  dark_gray: '#555555', blue: '#5555ff', green: '#55ff55', aqua: '#55ffff',
  red: '#ff5555', light_purple: '#ff55ff', yellow: '#ffff55', white: '#ffffff',
}

export function parseColor(value: unknown, fallback = '#ffffff') {
  if (typeof value !== 'string') return fallback
  const color = value.trim().toLowerCase()
  return minecraftColors[color] ?? (colorSchema.safeParse(color).success ? color : fallback)
}

const blockTextures: Record<string, string> = {
  oak_planks: 'pale_planks', birch_planks: 'pale_planks', pale_oak_planks: 'pale_planks',
  stone_bricks: 'pale_stone_bricks', stone: 'pale_stone', white_concrete: 'pale_stone',
  cobblestone: 'pale_cobblestone', dirt: 'pale_dirt', asphalt: 'asphalt',
}

export function resolveTexture(input: string) {
  const value = input.trim().toLowerCase().replace(/^(?:minecraft|mishanguc):/, '').replace(/\.png$/, '')
  const block = /^block\/([a-z_]+)$/.exec(value)?.[1]
  if (block && blockTextures[block]) return '/textures/backgrounds/' + blockTextures[block] + '.png'
  const bundled = /^(?:\/?textures\/)?(arrows|roads|backgrounds)\/([a-z\d_]+)$/.exec(value)
  return bundled ? '/textures/' + bundled[1] + '/' + bundled[2] + '.png' : undefined
}

type ParsedContent =
  | { type: 'text'; content: string; runs?: RichRun[] }
  | { type: 'shape'; width: number; height: number }
  | { type: 'mc-pattern'; pattern: string }
  | { type: 'image'; source: string }

function parseLooseComponent(input: string) {
  let offset = 0
  const skip = () => { while (/\s/.test(input[offset] ?? '')) offset++ }
  const error = () => new Error('Minecraft 文本组件格式无效。')
  function token(key = false): string {
    skip()
    const quote = input[offset]
    if (quote === '"' || quote === "'") {
      offset++
      let value = ''
      while (offset < input.length && input[offset] !== quote) {
        const char = input[offset++]
        if (char === '\\') {
          const escape = input[offset++]
          if (escape === 'u') {
            const code = input.slice(offset, offset + 4)
            if (!/^[0-9a-f]{4}$/i.test(code)) throw error()
            value += String.fromCharCode(parseInt(code, 16))
            offset += 4
          } else {
            value += ({ n: '\n', r: '\r', t: '\t', b: '\b', f: '\f' } as Record<string, string>)[escape] ?? escape
          }
        } else value += char
      }
      if (input[offset++] !== quote) throw error()
      return value
    }
    const start = offset
    const delimiters = key ? ':{}[],' : ',]}'
    while (offset < input.length && !delimiters.includes(input[offset])) offset++
    const value = input.slice(start, offset).trim()
    if (!value) throw error()
    return value
  }

  function value(depth: number): unknown {
    if (depth > 64) throw error()
    skip()
    const char = input[offset]
    if (char === '{' || char === '[') {
      offset++
      const items: unknown[] = []
      const fields: Record<string, unknown> = Object.create(null)
      const end = char === '{' ? '}' : ']'
      skip()
      while (input[offset] !== end) {
        if (char === '{') {
          const key = token(true)
          skip()
          if (input[offset++] !== ':') throw error()
          fields[key] = value(depth + 1)
        } else items.push(value(depth + 1))
        skip()
        if (input[offset] === end) break
        if (input[offset++] !== ',') throw error()
        skip()
      }
      offset++
      return char === '{' ? fields : items
    }
    const result = token()
    if (char === '"' || char === "'") return result
    if (result === 'true' || result === 'false') return result === 'true'
    if (/^[-+]?\d+(?:\.\d+)?[bslfd]?$/i.test(result)) return Number(result.replace(/[bslfd]$/i, ''))
    return result
  }
  const result = value(0)
  skip()
  if (offset !== input.length) throw error()
  return result
}

function collectRuns(component: unknown, inherited: Omit<RichRun, 'text'>, runs: RichRun[], depth = 0): void {
  if (depth > 64) throw new Error('Minecraft 文本组件嵌套过深。')
  if (Array.isArray(component)) {
    for (const child of component) collectRuns(child, inherited, runs, depth + 1)
  } else if (typeof component === 'string' || typeof component === 'number') {
    runs.push({ ...inherited, text: String(component) })
  } else if (component && typeof component === 'object') {
    const entry = component as Record<string, unknown>
    const style = { ...inherited }
    if (typeof entry.color === 'string') style.color = parseColor(entry.color, inherited.color)
    for (const key of ['bold', 'italic', 'underline', 'strikethrough'] as const) {
      const value = key === 'underline' ? entry.underlined ?? entry.underline : entry[key]
      if (typeof value === 'boolean' || value === 0 || value === 1) style[key] = Boolean(value)
    }
    collectRuns(entry.text ?? entry.fallback ?? entry.translate ?? entry.keybind ?? entry.selector, style, runs, depth + 1)
    if (entry.extra) collectRuns(entry.extra, style, runs, depth + 1)
  }
}

export function parseMcText(input: string): ParsedContent {
  const directive = /^-(json|nbt|rect|pattern|texture)(?:\s+|$)([\s\S]*)$/.exec(input.trim())
  if (!directive) return { type: 'text', content: input }
  const [, type, payload] = directive
  switch (type) {
    case 'pattern': {
      const pattern = resolvePattern(payload)
      if (!pattern) throw new Error('找不到 Minecraft 图案：' + payload)
      return { type: 'mc-pattern', pattern: pattern.name }
    }
    case 'rect': {
      const [width, height, ...rest] = payload.trim().split(/\s+/).map(Number)
      if (rest.length || ![width, height].every((size) => Number.isFinite(size) && size > 0 && size <= 16384)) {
        throw new Error('矩形格式为 -rect 宽 高。')
      }
      return { type: 'shape', width, height }
    }
    case 'texture': {
      const source = resolveTexture(payload)
      if (!source) throw new Error('找不到内置贴图：' + payload)
      return { type: 'image', source }
    }
    default: {
      const component = parseLooseComponent(payload)
      if (component && typeof component === 'object' && 'sprite' in component && typeof component.sprite === 'string') {
        const source = resolveTexture(component.sprite)
        if (!source) throw new Error('找不到内置贴图：' + component.sprite)
        return { type: 'image', source }
      }
      const runs: RichRun[] = []
      collectRuns(component, {}, runs)
      return { type: 'text', content: runs.map((run) => run.text).join(''), runs }
    }
  }
}
