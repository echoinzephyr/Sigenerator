import { invoke, isTauri } from '@tauri-apps/api/core'
import DOMPurify from 'dompurify'
import { create } from 'zustand'
import { deleteLocal, listLocal, saveLocal } from '../utils/localLibrary'
import { loadImage, toDataUrl } from '../renderer/exportEngine'

interface CustomAsset { id: string; name: string; mime: string; dataBase64: string }
interface Assets {
  assets: CustomAsset[]
  load: () => Promise<void>
  import: (file: File) => Promise<CustomAsset>
  remove: (id: string) => Promise<void>
}

export const assetSource = (asset: CustomAsset) => 'data:' + asset.mime + ';base64,' + asset.dataBase64

export const useAssets = create<Assets>((set) => ({
  assets: [],
  load: async () => {
    const assets = isTauri() ? await invoke<CustomAsset[]>('list_custom_assets') : await listLocal<CustomAsset>('assets')
    set({ assets })
  },
  import: async (file) => {
    if (file.size > 8 * 1024 * 1024) throw new Error('单个素材最多 8 MB。')
    let blob: Blob = file
    const svg = /\.svg$/i.test(file.name)
    if (!svg && !/\.png$/i.test(file.name)) throw new Error('请选择 SVG 或 PNG 素材。')
    const mime = svg ? 'image/svg+xml' : 'image/png'
    if (svg) {
      const clean = DOMPurify.sanitize(await file.text(), {
        USE_PROFILES: { svg: true, svgFilters: true },
        FORBID_TAGS: ['foreignObject', 'style', 'animate', 'set'],
        FORBID_ATTR: ['style'],
      })
      const parsed = new DOMParser().parseFromString(clean, 'image/svg+xml')
      const root = parsed.documentElement
      if (root.localName !== 'svg') throw new Error('SVG 文件格式无效。')
      root.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
      for (const element of root.querySelectorAll('*')) {
        for (const attribute of ['href', 'xlink:href']) {
          const href = element.getAttribute(attribute)
          if (href && !href.startsWith('#')) element.removeAttribute(attribute)
        }
      }
      blob = new Blob([new XMLSerializer().serializeToString(root)], { type: mime })
    } else {
      const signature = new Uint8Array(await file.slice(0, 8).arrayBuffer())
      if ([137, 80, 78, 71, 13, 10, 26, 10].some((byte, index) => signature[index] !== byte)) {
        throw new Error('PNG 文件格式无效。')
      }
      blob = new Blob([file], { type: mime })
    }
    const dataUrl = await toDataUrl(blob)
    await loadImage(dataUrl)
    const dataBase64 = dataUrl.split(',')[1]
    const entry = { name: file.name, mime, dataBase64 }
    const asset = isTauri() ? await invoke<CustomAsset>('import_custom_asset', entry) : { ...entry, id: crypto.randomUUID() }
    if (!isTauri()) await saveLocal('assets', asset)
    set((state) => ({ assets: [...state.assets, asset] }))
    return asset
  },
  remove: async (id) => {
    if (isTauri()) await invoke('delete_custom_asset', { id })
    else await deleteLocal('assets', id)
    set((state) => ({ assets: state.assets.filter((asset) => asset.id !== id) }))
  },
}))
