import { invoke, isTauri } from '@tauri-apps/api/core'
import { Image as TauriImage, transformImage } from '@tauri-apps/api/image'
import { open, save } from '@tauri-apps/plugin-dialog'
import { writeFile } from '@tauri-apps/plugin-fs'
import { pdfFontUrl, pixelFontName, pixelFontUrl } from '../assets/fonts'
import { canvasSize, type SignDocument } from '../types/document'

const xlink = 'http://www.w3.org/1999/xlink'
const xmlns = 'http://www.w3.org/2000/xmlns/'
const svgNamespace = 'http://www.w3.org/2000/svg'
const fontCache = new Map<string, Promise<string>>()

function fontData(url: string) {
  let pending = fontCache.get(url)
  if (!pending) {
    pending = fetch(url).then(async (response) => {
      if (!response.ok) throw new Error('无法读取导出字体。')
      const bytes = await response.arrayBuffer()
      return new Blob([bytes], { type: response.headers.get('content-type') ?? 'application/octet-stream' })
    }).then(toDataUrl).catch((error) => {
      fontCache.delete(url)
      throw error
    })
    fontCache.set(url, pending)
  }
  return pending
}

export async function toSvg(source: SVGSVGElement, width = Number(source.getAttribute('width')), height = Number(source.getAttribute('height'))) {
  await document.fonts?.ready
  const svg = source.cloneNode(true) as SVGSVGElement
  svg.setAttributeNS(xmlns, 'xmlns:xlink', xlink)
  svg.setAttribute('version', '1.1')
  svg.setAttribute('width', String(width))
  svg.setAttribute('height', String(height))
  if (Array.from(svg.querySelectorAll('[font-family]')).some((node) => node.getAttribute('font-family')?.includes(pixelFontName))) {
    const style = document.createElementNS(svgNamespace, 'style')
    style.textContent = '@font-face{font-family:"' + pixelFontName + '";src:url("' + await fontData(pixelFontUrl)
      + '") format("woff2");font-weight:100 900;}'
    svg.prepend(style)
  }
  const pending = new Map<string, Promise<string>>()
  for (const image of svg.querySelectorAll('image')) {
    const href = image.getAttribute('href')
    if (!href) continue
    if (href.startsWith('/textures/') && !pending.has(href)) {
      pending.set(href, fetch(href).then((response) => {
        if (!response.ok || !response.headers.get('Content-Type')?.startsWith('image/')) throw new Error('无法读取贴图：' + href)
        return response.blob()
      }).then(toDataUrl))
    }
  }
  await Promise.all(Array.from(svg.querySelectorAll('image'), async (image) => {
    const href = image.getAttribute('href')
    if (!href) return
    const resolved = await (pending.get(href) ?? href)
    image.setAttributeNS(xlink, 'xlink:href', resolved)
    image.removeAttribute('href')
  }))
  return svg
}

export function serializeSvg(svg: SVGSVGElement) {
  return '<?xml version="1.0" encoding="UTF-8"?>\n' + new XMLSerializer().serializeToString(svg)
}

export function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('无法渲染图片。'))
    image.src = url
  })
}

export function sizeForDimensions(size: { width: number; height: number }, options: { scale: number; width?: number; height?: number }) {
  const width = Math.round(options.width ?? (options.height ? options.height * size.width / size.height : size.width * options.scale))
  const height = Math.round(options.height ?? (options.width ? options.width * size.height / size.width : size.height * options.scale))
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 || width > 16384 || height > 16384 || width * height > 67108864) {
    throw new Error('尺寸超出范围（每边最多 16384 px，总计最多 67108864 px）。')
  }
  return { width, height }
}

export function sizeForExport(doc: SignDocument, options: { scale: number; width?: number; height?: number }) {
  return sizeForDimensions(canvasSize(doc), options)
}

function canvasAt(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('无法初始化画布。')
  return { canvas, context }
}

export async function rasterizeSvg(
  source: SVGSVGElement,
  nativeSize: { width: number; height: number },
  width: number,
  height: number,
  options?: { background?: string; pixel?: boolean; stripBoardBg?: boolean },
) {
  const { canvas, context } = canvasAt(width, height)
  if (options?.background) {
    context.fillStyle = options.background
    context.fillRect(0, 0, width, height)
  }
  const pixel = Boolean(options?.pixel)
  const nativeWidth = pixel ? Math.min(width, nativeSize.width) : width
  const nativeHeight = pixel ? Math.min(height, nativeSize.height) : height
  const svg = await toSvg(source, nativeWidth, nativeHeight)
  if (options?.stripBoardBg) {
    const firstRect = svg.querySelector(':scope > rect')
    if (firstRect) firstRect.setAttribute('fill', 'none')
  }
  const url = URL.createObjectURL(new Blob([serializeSvg(svg)], { type: 'image/svg+xml' }))
  try {
    const image = await loadImage(url)
    context.imageSmoothingEnabled = !pixel
    context.drawImage(image, 0, 0, width, height)
    return canvas
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function rasterize(source: SVGSVGElement, doc: SignDocument, width: number, height: number, background?: string) {
  return rasterizeSvg(source, canvasSize(doc), width, height, { background, pixel: doc.renderTheme === 'minecraft' })
}

export function canvasPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('无法生成 PNG。')), 'image/png'))
}

export async function writeExport(blob: Blob, filename: string, extension: string) {
  if (isTauri()) {
    const path = await save({ defaultPath: filename, filters: [{ name: extension.toUpperCase(), extensions: [extension] }] })
    if (!path) return false
    await writeFile(path, new Uint8Array(await blob.arrayBuffer()))
    return true
  }
  download(blob, filename)
  return true
}

export function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

type Tile = { row: number; column: number; dataBase64: string }

export async function exportTiles(source: SVGSVGElement, doc: SignDocument, background?: string) {
  if (!isTauri()) throw new Error('请选择桌面应用以批量写入切片。')
  if (doc.canvasMode !== 'minecraft') throw new Error('请先启用 Minecraft 方块画布。')
  const dir = await open({ title: '选择切片目录', directory: true, recursive: true })
  if (!dir) return 0
  const { width, height } = canvasSize(doc)
  const canvas = await rasterize(source, doc, width, height, background)
  const side = doc.pixelsPerBlock
  const target = canvasAt(side, side)
  const tiles: Tile[] = []
  for (let row = 0; row < doc.blocksHeight; row++) {
    for (let column = 0; column < doc.blocksWidth; column++) {
      target.context.clearRect(0, 0, side, side)
      target.context.imageSmoothingEnabled = false
      target.context.drawImage(canvas, column * side, row * side, side, side, 0, 0, side, side)
      const png = await canvasPng(target.canvas)
      const dataBase64 = (await toDataUrl(png)).split(',')[1]
      tiles.push({ row: row + 1, column: column + 1, dataBase64 })
    }
  }
  return invoke<number>('write_tile_batch', { dir, tiles })
}

export async function copyPng(canvas: HTMLCanvasElement) {
  if (isTauri()) {
    const context = canvas.getContext('2d')!
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height)
    const image = await TauriImage.new(new Uint8Array(pixels.data), canvas.width, canvas.height)
    try { await invoke('plugin:clipboard-manager|write_image', { image: transformImage(image) }) }
    finally { await image.close() }
  } else {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': await canvasPng(canvas) })])
  }
}

export async function exportPdfFromSvg(source: SVGSVGElement, size: { width: number; height: number }, options: {
  a4: boolean; margin: number; physical?: { widthMm: number; heightMm: number }
}) {
  const [{ jsPDF }] = await Promise.all([import('jspdf'), import('svg2pdf.js')])
  const { width, height } = size
  const margin = options.margin
  if (!Number.isFinite(margin) || margin < 0 || margin > 100) throw new Error('PDF 边距须为 0 到 100 mm。')
  const widthMm = options.physical?.widthMm ?? width * 25.4 / 96
  const heightMm = options.physical?.heightMm ?? height * 25.4 / 96
  // jsPDF limits each page edge to 14,400 points (5,080 mm).
  const fit = Math.min(1, (5080 - margin * 2) / Math.max(widthMm, heightMm))
  const pdf = new jsPDF({ unit: 'mm', orientation: width >= height ? 'landscape' : 'portrait',
    format: options.a4 ? 'a4' : [widthMm * fit + margin * 2, heightMm * fit + margin * 2], compress: true })
  const pageW = pdf.internal.pageSize.getWidth()
  const pageH = pdf.internal.pageSize.getHeight()
  const scale = Math.min((pageW - margin * 2) / widthMm, (pageH - margin * 2) / heightMm)
  if (scale <= 0) throw new Error('PDF 边距超过页面大小。')
  const svg = await toSvg(source)
  const unicode = Array.from(svg.querySelectorAll('text')).filter((node) => /[^\x20-\x7e]/.test(node.textContent ?? ''))
  if (unicode.length) {
    const family = 'SignNotoSansSC'
    const font = (await fontData(pdfFontUrl)).split(',')[1]
    pdf.addFileToVFS('NotoSansSC.ttf', font)
    pdf.addFont('NotoSansSC.ttf', family, 'normal')
    for (const text of unicode) {
      text.setAttribute('font-family', family)
      text.setAttribute('font-style', 'normal')
      text.setAttribute('font-weight', '400')
      for (const span of text.querySelectorAll('tspan')) {
        span.removeAttribute('font-style')
        span.removeAttribute('font-weight')
      }
    }
  }
  await pdf.svg(svg, { x: (pageW - widthMm * scale) / 2, y: (pageH - heightMm * scale) / 2,
    width: widthMm * scale, height: heightMm * scale })
  return pdf.output('blob')
}

export async function exportPdf(source: SVGSVGElement, doc: SignDocument, options: { a4: boolean; margin: number }) {
  return exportPdfFromSvg(source, canvasSize(doc), options)
}
