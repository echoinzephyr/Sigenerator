import { invoke, isTauri } from '@tauri-apps/api/core'
import { z } from 'zod'
import { create } from 'zustand'
import type { DesignerKind } from '../studio/types/studio'

export type SurfaceThemeId = 'graphite' | 'studio-gray' | 'midnight' | 'oled'
export type UiScale = 90 | 100 | 110 | 115 | 125
export type CanvasGridStyle = 'dots' | 'grid' | 'none'
export type DefaultExportFormat = 'png' | 'svg' | 'pdf'
export type SignFontTarget = 'gb5768' | 'shanghai-metro' | 'mtr' | 'jr' | 'beijing'

export interface SurfacePalette {
  id: SurfaceThemeId
  name: string
  desc: string
  swatch: string
  bg: string
  bgDeep: string
  sidebar: string
  panel: string
  raised: string
  surface: string
  hover: string
  border: string
  borderStrong: string
}

export const surfaceThemes: Record<SurfaceThemeId, SurfacePalette> = {
  graphite: {
    id: 'graphite',
    name: '石墨灰',
    desc: '默认深灰',
    swatch: '#15161a',
    bg: '#111113',
    bgDeep: '#0d0d10',
    sidebar: '#141417',
    panel: '#17171b',
    raised: '#1e1e23',
    surface: '#232329',
    hover: '#2a2a32',
    border: 'rgba(255, 255, 255, 0.075)',
    borderStrong: 'rgba(255, 255, 255, 0.135)',
  },
  'studio-gray': {
    id: 'studio-gray',
    name: '中灰影棚',
    desc: '偏亮灰底',
    swatch: '#262932',
    bg: '#1b1d23',
    bgDeep: '#15171c',
    sidebar: '#1f2229',
    panel: '#242730',
    raised: '#2b2f3a',
    surface: '#323744',
    hover: '#3a404f',
    border: 'rgba(255, 255, 255, 0.085)',
    borderStrong: 'rgba(255, 255, 255, 0.15)',
  },
  midnight: {
    id: 'midnight',
    name: '午夜深蓝',
    desc: '冷调暗房',
    swatch: '#121a29',
    bg: '#0c111b',
    bgDeep: '#080c14',
    sidebar: '#101623',
    panel: '#141c2c',
    raised: '#1b2538',
    surface: '#212d44',
    hover: '#283652',
    border: 'rgba(186, 210, 255, 0.085)',
    borderStrong: 'rgba(186, 210, 255, 0.16)',
  },
  oled: {
    id: 'oled',
    name: '纯黑',
    desc: '极暗背景',
    swatch: '#060608',
    bg: '#070709',
    bgDeep: '#030304',
    sidebar: '#0b0b0e',
    panel: '#101014',
    raised: '#17171d',
    surface: '#1d1d24',
    hover: '#25252e',
    border: 'rgba(255, 255, 255, 0.08)',
    borderStrong: 'rgba(255, 255, 255, 0.14)',
  },
}

export interface AccentPreset {
  id: string
  name: string
  desc: string
  hex: string
}

export const accentPresets: AccentPreset[] = [
  { id: 'amber', name: '琥珀橙', desc: '暖金高辨识', hex: '#F59E0B' },
  { id: 'blue', name: '轨交蓝', desc: '默认标准蓝', hex: '#3B82F6' },
  { id: 'emerald', name: '翡翠绿', desc: '精准导视绿', hex: '#10B981' },
  { id: 'crimson', name: '朱砂红', desc: '经典正红标', hex: '#EF4444' },
  { id: 'cyan', name: '冰川青', desc: '监视器冷青', hex: '#06B6D4' },
  { id: 'violet', name: '鸢尾紫', desc: '沉稳冷调紫', hex: '#8B5CF6' },
  { id: 'orange', name: '珊瑚橙', desc: '醒目警示橙', hex: '#F97316' },
  { id: 'silver', name: '银盐灰', desc: '零色偏校色', hex: '#E5E7EB' },
]

export interface UiFontPreset {
  id: string
  name: string
  stack: string
}

export const uiFontPresets: UiFontPreset[] = [
  { id: 'noto-sans-sc', name: '思源黑体（内置）', stack: '"Inter", "Noto Sans SC", "HarmonyOS Sans SC", "MiSans", "PingFang SC", sans-serif' },
  { id: 'harmony', name: 'HarmonyOS Sans', stack: '"HarmonyOS Sans SC", "Inter", "Noto Sans SC", sans-serif' },
  { id: 'misans', name: 'MiSans', stack: '"MiSans", "Inter", "Noto Sans SC", sans-serif' },
  { id: 'pingfang', name: '苹方 PingFang', stack: '"PingFang SC", "Inter", "Noto Sans SC", sans-serif' },
  { id: 'sarasa', name: '更纱黑体 Sarasa', stack: '"Sarasa UI SC", "Sarasa Gothic SC", "Noto Sans SC", sans-serif' },
  { id: 'yahei', name: '微软雅黑', stack: '"Microsoft YaHei UI", "Microsoft YaHei", "Noto Sans SC", sans-serif' },
]

export const signFontTargetLabels: Record<SignFontTarget, { name: string; sampleCn: string; sampleEn: string }> = {
  gb5768: { name: '国标道路标志 (GB 5768)', sampleCn: '京沪高速 · 苏州', sampleEn: 'Beijing-Shanghai Expwy 500 m' },
  'shanghai-metro': { name: '上海地铁', sampleCn: '人民广场 · 换乘 2 号线', sampleEn: 'People’s Square · Transfer Line 2' },
  mtr: { name: '港铁 MTR', sampleCn: '中環 · 往 柴灣', sampleEn: 'Central · To Chai Wan' },
  jr: { name: 'JR 东日本', sampleCn: '東京駅 · 山手線', sampleEn: 'Tōkyō · Yamanote Line JY 01' },
  beijing: { name: '北京地铁', sampleCn: '郭公庄 · 下一站 白盆窑', sampleEn: 'Guogongzhuang · Next Baipenyao' },
}

export interface AppSettings {
  surface: SurfaceThemeId
  accent: string
  followWindowsAccent: boolean
  uiFont: string
  uiScale: UiScale
  signFontOverrides: Partial<Record<SignFontTarget, string>>
  defaultDesigner: DesignerKind
  showGroupDividersByDefault: boolean
  canvasGrid: CanvasGridStyle
  snapEnabledByDefault: boolean
  defaultExportFormat: DefaultExportFormat
  defaultPngScale: 1 | 2 | 4
  defaultTransparentBg: boolean
  defaultPdfPage: 'fit' | 'a4'
  defaultPdfMargin: number
}

export const defaultSettings: AppSettings = {
  surface: 'graphite',
  accent: '#3B82F6',
  followWindowsAccent: false,
  uiFont: 'noto-sans-sc',
  uiScale: 100,
  signFontOverrides: {},
  defaultDesigner: 'mainsign',
  showGroupDividersByDefault: true,
  canvasGrid: 'dots',
  snapEnabledByDefault: true,
  defaultExportFormat: 'png',
  defaultPngScale: 2,
  defaultTransparentBg: false,
  defaultPdfPage: 'fit',
  defaultPdfMargin: 0,
}

const STORAGE_KEY = 'sign-generation.preferences.v3'

export const settingsSchema = z.object({
  surface: z.enum(['graphite', 'studio-gray', 'midnight', 'oled']).default(defaultSettings.surface),
  accent: z.string().regex(/^#[0-9a-fA-F]{6}$/).default(defaultSettings.accent),
  followWindowsAccent: z.boolean().default(defaultSettings.followWindowsAccent),
  uiFont: z.string().min(1).default(defaultSettings.uiFont),
  uiScale: z.union([z.literal(90), z.literal(100), z.literal(110), z.literal(115), z.literal(125)]).default(defaultSettings.uiScale),
  signFontOverrides: z.record(z.string(), z.string()).default({}),
  defaultDesigner: z.enum(['mainsign', 'wall', 'stasign', 'gbsign', 'freeboard']).default(defaultSettings.defaultDesigner),
  showGroupDividersByDefault: z.boolean().default(defaultSettings.showGroupDividersByDefault),
  canvasGrid: z.enum(['dots', 'grid', 'none']).default(defaultSettings.canvasGrid),
  snapEnabledByDefault: z.boolean().default(defaultSettings.snapEnabledByDefault),
  defaultExportFormat: z.enum(['png', 'svg', 'pdf']).default(defaultSettings.defaultExportFormat),
  defaultPngScale: z.union([z.literal(1), z.literal(2), z.literal(4)]).default(defaultSettings.defaultPngScale),
  defaultTransparentBg: z.boolean().default(defaultSettings.defaultTransparentBg),
  defaultPdfPage: z.enum(['fit', 'a4']).default(defaultSettings.defaultPdfPage),
  defaultPdfMargin: z.number().min(0).max(100).default(defaultSettings.defaultPdfMargin),
})

export function normalizeHex(raw: string): string | null {
  const cleaned = raw.trim().replace(/^#/, '')
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return '#' + cleaned.split('').map((c) => c + c).join('').toUpperCase()
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return '#' + cleaned.toUpperCase()
  }
  return null
}

function hexToRgb(hex: string): [number, number, number] {
  const n = normalizeHex(hex) ?? '#3B82F6'
  return [parseInt(n.slice(1, 3), 16), parseInt(n.slice(3, 5), 16), parseInt(n.slice(5, 7), 16)]
}

function mixHex(hex: string, target: [number, number, number], ratio: number): string {
  const [r, g, b] = hexToRgb(hex)
  const clampByte = (v: number) => Math.max(0, Math.min(255, Math.round(v)))
  const nr = clampByte(r + (target[0] - r) * ratio)
  const ng = clampByte(g + (target[1] - g) * ratio)
  const nb = clampByte(b + (target[2] - b) * ratio)
  return '#' + [nr, ng, nb].map((c) => c.toString(16).padStart(2, '0')).join('').toUpperCase()
}

export function computeAccentTokens(hex: string) {
  const base = normalizeHex(hex) ?? defaultSettings.accent
  const [r, g, b] = hexToRgb(base)
  // WCAG relative luminance to pick crisp dark or light foreground ink
  const linear = [r, g, b].map((c) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  const luminance = 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]
  const ink = luminance > 0.42 ? '#111215' : '#FFFFFF'
  const hover = luminance > 0.7 ? mixHex(base, [0, 0, 0], 0.12) : mixHex(base, [255, 255, 255], 0.14)
  const highlight = luminance < 0.25 ? mixHex(base, [255, 255, 255], 0.36) : base
  return {
    base,
    hover,
    highlight,
    ink,
    soft: `rgba(${r}, ${g}, ${b}, 0.16)`,
    softHover: `rgba(${r}, ${g}, ${b}, 0.24)`,
    border: `rgba(${r}, ${g}, ${b}, 0.46)`,
  }
}

export function resolveUiFontStack(uiFont: string): string {
  const preset = uiFontPresets.find((p) => p.id === uiFont)
  if (preset) return preset.stack
  const clean = uiFont.replaceAll('"', '').trim()
  return clean ? `"${clean}", "Inter", "Noto Sans SC", sans-serif` : uiFontPresets[0].stack
}

export function parseSettingsJson(raw: string): AppSettings {
  try {
    const parsed: unknown = JSON.parse(raw)
    const result = settingsSchema.safeParse(parsed)
    return result.success ? (result.data as AppSettings) : { ...defaultSettings }
  } catch {
    return { ...defaultSettings }
  }
}

function loadInitialSettings(): AppSettings {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return { ...defaultSettings }
    const raw = window.localStorage.getItem(STORAGE_KEY)
    return raw ? parseSettingsJson(raw) : { ...defaultSettings }
  } catch {
    return { ...defaultSettings }
  }
}

function persistSettings(settings: AppSettings) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
    }
  } catch { /* ignore storage quota errors */ }
}

export function applyAppearanceToDocument(settings: AppSettings) {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  const surface = surfaceThemes[settings.surface] ?? surfaceThemes.graphite
  const accent = computeAccentTokens(settings.accent)

  root.style.setProperty('--bg', surface.bg)
  root.style.setProperty('--bg-deep', surface.bgDeep)
  root.style.setProperty('--sidebar', surface.sidebar)
  root.style.setProperty('--panel', surface.panel)
  root.style.setProperty('--raised', surface.raised)
  root.style.setProperty('--surface', surface.surface)
  root.style.setProperty('--hover', surface.hover)
  root.style.setProperty('--border', surface.border)
  root.style.setProperty('--border-strong', surface.borderStrong)

  root.style.setProperty('--action', accent.base)
  root.style.setProperty('--action-hover', accent.hover)
  root.style.setProperty('--blue', accent.highlight)
  root.style.setProperty('--accent-ink', accent.ink)
  root.style.setProperty('--accent-soft', accent.soft)
  root.style.setProperty('--accent-soft-hover', accent.softHover)
  root.style.setProperty('--accent-border', accent.border)

  root.style.setProperty('--font-sans', resolveUiFontStack(settings.uiFont))
  const scaleFactor = settings.uiScale / 100
  root.style.setProperty('--ui-zoom', String(scaleFactor))
  root.style.zoom = settings.uiScale === 100 ? '' : `${settings.uiScale}%`
  root.dataset.canvasGrid = settings.canvasGrid
}

export async function fetchWindowsAccentColor(): Promise<string | null> {
  if (!isTauri()) return null
  try {
    const color = await invoke<string | null>('get_windows_accent_color')
    return color ? normalizeHex(color) : null
  } catch {
    return null
  }
}

interface SettingsStoreState {
  settings: AppSettings
  update: (patch: Partial<AppSettings>) => void
  setSignFontOverride: (target: SignFontTarget, font: string) => void
  reset: () => void
  importJson: (raw: string) => AppSettings
  syncWindowsAccent: () => Promise<boolean>
}

export const useSettings = create<SettingsStoreState>((set, get) => ({
  settings: loadInitialSettings(),
  update: (patch) => set((state) => {
    const next = { ...state.settings, ...patch }
    persistSettings(next)
    applyAppearanceToDocument(next)
    return { settings: next }
  }),
  setSignFontOverride: (target, font) => set((state) => {
    const overrides = { ...state.settings.signFontOverrides }
    if (font.trim()) overrides[target] = font.trim()
    else delete overrides[target]
    const next = { ...state.settings, signFontOverrides: overrides }
    persistSettings(next)
    return { settings: next }
  }),
  reset: () => {
    const next = { ...defaultSettings, signFontOverrides: {} }
    persistSettings(next)
    applyAppearanceToDocument(next)
    set({ settings: next })
  },
  importJson: (raw) => {
    const parsed = settingsSchema.parse(JSON.parse(raw)) as AppSettings
    persistSettings(parsed)
    applyAppearanceToDocument(parsed)
    set({ settings: parsed })
    return parsed
  },
  syncWindowsAccent: async () => {
    const hex = await fetchWindowsAccentColor()
    if (!hex) return false
    get().update({ accent: hex, followWindowsAccent: true })
    return true
  },
}))
