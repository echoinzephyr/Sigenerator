import { isTauri } from '@tauri-apps/api/core'
import { Clipboard, Download, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { SignSvgRenderer } from '../../renderer/SignSvgRenderer'
import {
  canvasPng, copyPng, exportPdfFromSvg, exportTiles, rasterizeSvg,
  serializeSvg, sizeForDimensions, toSvg, writeExport,
} from '../../renderer/exportEngine'
import { MainSignSvg } from '../../studio/mainsign/MainSignSvg'
import { GbSignSvg } from '../../studio/gbsign/GbSignSvg'
import { getGbSignDimensions } from '../../studio/gbsign/gbLayout'
import { computeFaceLayout } from '../../studio/mainsign/layoutEngine'
import { StationSignSvg } from '../../studio/stasign/StationSignSvg'
import {
  isFreeboard, isGbSign, isMainSign, isStationSign, isWallSign, stationTemplateMeta, wallSpecMeta,
  type StudioDocument,
} from '../../studio/types/studio'
import { WallSignSvg } from '../../studio/wall/WallSignSvg'
import { useSettings } from '../../store/settingsStore'
import { canvasSize } from '../../types/document'
import { safeFilename } from '../../utils/projectFiles'

type Format = 'png' | 'svg' | 'pdf' | 'tiles'
const formats: { id: Format; name: string }[] = [
  { id: 'png', name: 'PNG' }, { id: 'svg', name: 'SVG' }, { id: 'pdf', name: 'PDF' }, { id: 'tiles', name: 'MC切片' },
]

export function getStudioDimensions(doc: StudioDocument, faceIndex?: 0 | 1): { width: number; height: number } {
  if (isMainSign(doc)) {
    const face = doc.faces[faceIndex ?? doc.activeFaceIndex]
    const layout = computeFaceLayout(face, doc.sizePreset)
    return { width: layout.width, height: layout.height }
  }
  if (isWallSign(doc)) return { width: wallSpecMeta[doc.spec].width, height: wallSpecMeta[doc.spec].height }
  if (isStationSign(doc)) return { width: stationTemplateMeta[doc.template].width, height: stationTemplateMeta[doc.template].height }
  if (isGbSign(doc)) {
    const { width, height } = getGbSignDimensions(doc)
    return { width, height }
  }
  return canvasSize(doc)
}

export function ExportModal({ doc, close, notify }: { doc: StudioDocument; close: () => void; notify: (message: string) => void }) {
  const pref = useSettings.getState().settings
  const dialog = useRef<HTMLDialogElement>(null)
  const svg = useRef<SVGSVGElement>(null)
  const [format, setFormat] = useState<Format>(pref.defaultExportFormat)
  const [scale, setScale] = useState(String(pref.defaultPngScale))
  const [name, setName] = useState(doc.name)
  const [width, setWidth] = useState('')
  const [height, setHeight] = useState('')
  const [background, setBackground] = useState('')
  const [stripBoardBg, setStripBoardBg] = useState(!isGbSign(doc) && pref.defaultTransparentBg)
  const [gbDimensions, setGbDimensions] = useState(false)
  const [faceIdx, setFaceIdx] = useState<0 | 1>(isMainSign(doc) ? doc.activeFaceIndex : 0)
  const [page, setPage] = useState(pref.defaultPdfPage)
  const [margin, setMargin] = useState(String(pref.defaultPdfMargin))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [pixelPreviewUrl, setPixelPreviewUrl] = useState('')

  const freeboard = isFreeboard(doc)
  const isPixel = freeboard && doc.renderTheme === 'minecraft'
  const gb = isGbSign(doc) ? getGbSignDimensions(doc, gbDimensions) : undefined
  const actual = gb ?? getStudioDimensions(doc, faceIdx)

  useEffect(() => { dialog.current?.showModal() }, [])

  useEffect(() => {
    if (!isPixel) { setPixelPreviewUrl(''); return }
    let active = true
    const timer = window.setTimeout(async () => {
      if (!svg.current) return
      try {
        const canvas = await rasterizeSvg(svg.current, actual, actual.width, actual.height, { background: background || undefined, pixel: true })
        if (active) setPixelPreviewUrl(canvas.toDataURL('image/png'))
      } catch { /* fallback to vector */ }
    }, 80)
    return () => { active = false; window.clearTimeout(timer) }
  }, [doc, isPixel, actual.width, actual.height, background])

  const options = {
    scale: scale === 'custom' ? 1 : Number(scale),
    width: scale === 'custom' && width !== '' ? Number(width) : undefined,
    height: scale === 'custom' && height !== '' ? Number(height) : undefined,
  }
  let dimensions = actual
  try { if (format === 'png') dimensions = sizeForDimensions(actual, options) } catch { /* Validation runs before export. */ }

  async function run(copy = false) {
    if (!svg.current || busy) return
    setBusy(true)
    setError('')
    try {
      if (!copy && format === 'tiles' && freeboard) {
        const count = await exportTiles(svg.current, doc, background || undefined)
        if (count) { notify('已导出 ' + count + ' 张方块切片'); close() }
        return
      }
      let blob: Blob
      const extension = copy ? 'png' : format
      if (extension === 'png') {
        const { width: outW, height: outH } = sizeForDimensions(actual, options)
        const canvas = await rasterizeSvg(svg.current, actual, outW, outH, {
          background: stripBoardBg ? undefined : (background || undefined),
          pixel: isPixel,
          stripBoardBg,
        })
        if (copy) { await copyPng(canvas); notify('PNG 已复制到剪贴板'); return }
        blob = await canvasPng(canvas)
      } else if (extension === 'svg') {
        const outSvg = await toSvg(svg.current)
        if (gb) {
          outSvg.setAttribute('width', gb.canvasWidthMm + 'mm')
          outSvg.setAttribute('height', gb.canvasHeightMm + 'mm')
        }
        if (stripBoardBg) {
          const firstRect = outSvg.querySelector(':scope > rect')
          if (firstRect) firstRect.setAttribute('fill', 'none')
        }
        blob = new Blob([serializeSvg(outSvg)], { type: 'image/svg+xml' })
      } else {
        blob = await exportPdfFromSvg(svg.current, actual, {
          a4: page === 'a4', margin: Number(margin),
          physical: gb ? { widthMm: gb.canvasWidthMm, heightMm: gb.canvasHeightMm } : undefined,
        })
      }
      const suffix = isMainSign(doc) && doc.dualFace ? (faceIdx === 0 ? '_正面' : '_背面') : ''
      if (await writeExport(blob, safeFilename(name + suffix) + '.' + extension, extension)) {
        notify('已导出 ' + extension.toUpperCase())
        close()
      }
    } catch (err) { setError(err instanceof Error ? err.message : String(err)) }
    finally { setBusy(false) }
  }

  return <dialog className="export-dialog" ref={dialog} onCancel={(event) => { event.preventDefault(); if (!busy) close() }}>
    <header className="dialog-header">
      <h2>导出导视牌</h2>
      <button aria-label="关闭导出窗口" disabled={busy} onClick={close}><X size={16} /></button>
    </header>
    <div className="export-body">
      <div className="export-visual">
        <div className="export-preview" style={{ position: 'relative' }}>
          <div style={pixelPreviewUrl ? { position: 'absolute', opacity: 0, pointerEvents: 'none' } : { display: 'contents' }}>
            {isMainSign(doc) && <MainSignSvg doc={doc} faceIndex={faceIdx} svgRef={svg} />}
            {isWallSign(doc) && <WallSignSvg doc={doc} svgRef={svg} />}
            {isStationSign(doc) && <StationSignSvg doc={doc} svgRef={svg} />}
            {isGbSign(doc) && <GbSignSvg doc={doc} dimensions={gbDimensions} svgRef={svg} />}
            {isFreeboard(doc) && <SignSvgRenderer doc={doc} svgRef={svg} />}
          </div>
          {pixelPreviewUrl && <img src={pixelPreviewUrl} alt={doc.name} />}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="mono">{gb && format !== 'png'
            ? `${gb.canvasWidthMm} × ${gb.canvasHeightMm} mm` : `${dimensions.width} × ${dimensions.height} px`}</span>
          <span className="mono muted">{isPixel ? '像素锐利模式' : '纯矢量高清模式'}</span>
        </div>
      </div>

      <div className="export-settings">
        <div className="field">
          <span>导出格式</span>
          <div className="segmented">
            {formats.map(({ id, name: label }) => {
              const disabled = id === 'tiles' && (!freeboard || doc.canvasMode !== 'minecraft' || !isTauri())
              return <button type="button" key={id} disabled={busy || disabled}
                title={disabled ? '需在自由画布桌面端启用方块模式' : label}
                className={format === id ? 'active' : ''}
                onClick={() => { setFormat(id); setError('') }}>{label}</button>
            })}
          </div>
        </div>

        {isMainSign(doc) && doc.dualFace && <div className="field">
          <span>导出面板</span>
          <div className="segmented">
            <button type="button" className={faceIdx === 0 ? 'active' : ''} onClick={() => setFaceIdx(0)}>画板 1 (正面)</button>
            <button type="button" className={faceIdx === 1 ? 'active' : ''} onClick={() => setFaceIdx(1)}>画板 2 (背面)</button>
          </div>
        </div>}

        {format !== 'tiles' && <label className="field"><span>文件名</span><input value={name} onChange={(event) => setName(event.target.value)} /></label>}
        {format === 'png' && <>
          <label className="field"><span>导出倍率</span>
            <select value={scale} onChange={(event) => setScale(event.target.value)}>
              <option value="1">1× ({actual.width}×{actual.height})</option>
              <option value="2">2× 推荐 ({actual.width * 2}×{actual.height * 2})</option>
              <option value="4">4× 超清 ({actual.width * 4}×{actual.height * 4})</option>
              <option value="custom">自定义像素</option>
            </select>
          </label>
          {scale === 'custom' && <div className="fields-grid">
            <label className="field"><span>宽度</span><input type="number" min="1" max="16384" placeholder={String(actual.width)} value={width} onChange={(event) => setWidth(event.target.value)} /></label>
            <label className="field"><span>高度</span><input type="number" min="1" max="16384" placeholder={String(actual.height)} value={height} onChange={(event) => setHeight(event.target.value)} /></label>
          </div>}
        </>}
        {gb && <label className="wizard-check">
          <input type="checkbox" checked={gbDimensions} onChange={(event) => setGbDimensions(event.target.checked)} />
          <span>包含工程尺寸标注</span>
        </label>}
        {(format === 'png' || format === 'svg') && !freeboard && !gb && <label className="wizard-check" style={{ marginTop: 2 }}>
          <input type="checkbox" checked={stripBoardBg} onChange={(e) => setStripBoardBg(e.target.checked)} />
          <span>移除底板背景（导出透明底）</span>
        </label>}
        {(format === 'png' || format === 'tiles') && !stripBoardBg && <div className="fields-grid">
          <label className="field"><span>画板外背景</span>
            <select value={background ? 'solid' : 'transparent'} onChange={(event) => setBackground(event.target.value === 'solid' ? '#ffffff' : '')}>
              <option value="transparent">透明背景</option><option value="solid">纯色填充</option>
            </select>
          </label>
          {background && <label className="field"><span>填充颜色</span><input type="color" value={background} onChange={(event) => setBackground(event.target.value)} /></label>}
        </div>}
        {format === 'pdf' && <>
          <label className="field"><span>页面规格</span>
            <select value={page} onChange={(event) => setPage(event.target.value as 'fit' | 'a4')}><option value="fit">适应画板尺寸</option><option value="a4">A4 印刷纸张</option></select>
          </label>
          <label className="field"><span>边距（mm）</span><input type="number" min="0" max="100" value={margin} onChange={(event) => setMargin(event.target.value)} /></label>
        </>}
        {format === 'tiles' && freeboard && <p className="muted" style={{ margin: 0, fontSize: 12 }}>
          将按方块网格切分为 <strong>{doc.blocksWidth} × {doc.blocksHeight}</strong> 张 PNG（每格 {doc.pixelsPerBlock} px），自动命名 <code>sign_r1_c1.png</code>。
        </p>}
        {error && <p className="form-error" role="alert">{error}</p>}
      </div>
    </div>
    <footer className="dialog-footer">
      {format === 'png' && <button className="action" disabled={busy} onClick={() => void run(true)}><Clipboard size={14} /> 复制 PNG</button>}
      <button className="action primary" disabled={busy} onClick={() => void run()}><Download size={14} /> {busy ? '正在导出…' : '导出文件'}</button>
    </footer>
  </dialog>
}
