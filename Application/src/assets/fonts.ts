import { invoke, isTauri } from '@tauri-apps/api/core'
import { useSettings, type SignFontTarget } from '../store/settingsStore'
import type { RenderTheme, StandardId } from '../types/document'

export interface SystemFontInfo { family: string; chinese: boolean; monospace: boolean }
export const pixelFontName = 'Sign Generation Pixel'
export const pixelFontUrl = '/fonts/FusionPixel.woff2'
export const pdfFontUrl = '/fonts/NotoSansSC.ttf'

export const fonts: Record<StandardId, string> = {
  gb5768: '"交通标志专用字体","汉仪中黑","Noto Sans SC","HarmonyOS Sans SC","Microsoft YaHei",Arial,sans-serif',
  'shanghai-metro': '"Noto Sans SC","Source Han Sans SC","HarmonyOS Sans SC","Inter","Microsoft YaHei",Arial,sans-serif',
  // MTR Song is proprietary and resolved from the local system when available.
  mtr: '"MTR Song","Noto Serif TC","Songti TC","PMingLiU",serif',
  jr: '"ShinGo","BIZ UDPGothic","Yu Gothic","Noto Sans JP","Noto Sans SC",Meiryo,sans-serif',
  minecraft: '"' + pixelFontName + '","Fusion Pixel","Unifont","Noto Sans SC",monospace',
  custom: '"Inter","Noto Sans SC","HarmonyOS Sans SC","Microsoft YaHei",sans-serif',
}
// Myriad Pro is proprietary. Helvetica and Arial are system fallbacks.
export const mtrLatin = '"Myriad Pro","Helvetica Neue",Helvetica,Arial,sans-serif'
export const systemFonts = () => isTauri() ? invoke<SystemFontInfo[]>('list_system_fonts') : Promise.resolve([])

export function fontFamily(preferred: string, standard: StandardId, theme: RenderTheme, overrideKey?: SignFontTarget) {
  if (theme === 'modern' && standard === 'mtr' && preferred === 'Myriad Pro') return mtrLatin
  const fallback = fonts[theme === 'minecraft' ? 'minecraft' : standard]
  if (preferred) return '"' + preferred.replaceAll('"', '') + '",' + fallback
  if (theme !== 'minecraft') {
    const key: SignFontTarget | undefined = overrideKey ?? (standard === 'custom' || standard === 'minecraft' ? undefined : standard)
    const userFont = key ? useSettings.getState().settings.signFontOverrides[key] : undefined
    if (userFont) return '"' + userFont.replaceAll('"', '') + '",' + fallback
  }
  return fallback
}
