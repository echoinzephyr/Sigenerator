import { JrStationCode } from '../studio/components/JrStationCode'
import { useId, type Ref } from 'react'
import { fontFamily, mtrLatin } from '../assets/fonts'
import { pictogramsById } from '../assets/pictograms'
import { resolveArrowGeometry } from '../standards/arrows'
import { GB_COLORS } from '../standards/gb5768Spec'
import { resolvePattern } from '../standards/minecraft/patterns'
import { canvasSize, type NodeOf, type SceneNode, type SignDocument } from '../types/document'

export function contrastOutline(color: string) {
  if (!color.startsWith('#')) return '#151515'
  const hex = color.slice(1, color.length <= 5 ? 4 : 7)
  const full = hex.length === 3 ? [...hex].map((digit) => digit.repeat(2)).join('') : hex
  const rgb = [0, 2, 4].map((offset) => parseInt(full.slice(offset, offset + 2), 16))
  return rgb[0] * .299 + rgb[1] * .587 + rgb[2] * .114 > 135 ? '#151515' : '#ffffff'
}

/** Deterministic subtle tile tonal shifts for Hong Kong MTR ceramic mosaic tiles */
const mosaicShifts = [
  '#ffffff', '#000000', '#ffffff', '#000000', '#ffffff', '#000000', '#ffffff', '#000000',
  '#000000', '#ffffff', '#000000', '#ffffff', '#ffffff', '#000000', '#ffffff', '#000000',
  '#ffffff', '#ffffff', '#000000', '#ffffff', '#000000', '#ffffff', '#000000', '#ffffff',
  '#000000', '#ffffff', '#ffffff', '#000000', '#ffffff', '#000000', '#000000', '#ffffff',
]
const mosaicAlphas = [
  0.07, 0.05, 0.03, 0.09, 0.05, 0.02, 0.08, 0.04,
  0.06, 0.09, 0.03, 0.05, 0.02, 0.08, 0.06, 0.03,
  0.04, 0.08, 0.06, 0.02, 0.09, 0.04, 0.05, 0.07,
  0.03, 0.06, 0.08, 0.04, 0.05, 0.07, 0.02, 0.09,
]

function Board({ doc, uid }: { doc: SignDocument; uid: string }) {
  const { width: w, height: h, boardStyle } = doc
  const { color, radius, border, borderColor, texture, mosaic } = boardStyle
  const pattern = uid + '-board'
  const blockWidth = w / doc.blocksWidth
  const blockHeight = h / doc.blocksHeight
  const stroke = Math.min(w, h) * .0145
  return <>
    <defs>
      {texture && <pattern id={pattern} width={blockWidth} height={blockHeight} patternUnits="userSpaceOnUse">
        <image href={'/textures/backgrounds/' + texture + '.png'} width={blockWidth} height={blockHeight}
          preserveAspectRatio="none" style={{ imageRendering: 'pixelated' }} />
      </pattern>}
      {!texture && mosaic && <pattern id={pattern} width="96" height="48" patternUnits="userSpaceOnUse">
        <rect width="96" height="48" fill={color} />
        {Array.from({ length: 32 }, (_, index) => {
          const col = index % 8
          const row = Math.floor(index / 8)
          return <rect key={index} x={col * 12 + 0.6} y={row * 12 + 0.6} width="10.8" height="10.8" rx="0.6"
            fill={mosaicShifts[index]} opacity={mosaicAlphas[index]} />
        })}
        <path d="M0 0H96 M0 12H96 M0 24H96 M0 36H96 M0 48H96 M0 0V48 M12 0V48 M24 0V48 M36 0V48 M48 0V48 M60 0V48 M72 0V48 M84 0V48 M96 0V48"
          fill="none" stroke="#0b151e" opacity=".28" strokeWidth="1.1" />
      </pattern>}
    </defs>
    <rect width={w} height={h} rx={radius} fill={color} />
    {(texture || mosaic) && <rect width={w} height={h} rx={radius} fill={'url(#' + pattern + ')'}
      opacity={texture ? boardStyle.textureOpacity ?? 1 : 1} />}
    {(border === 'double' ? [1.2, 2.75] : border === 'single' ? [1.2] : []).map((step) => {
      const inset = stroke * step
      return <rect key={step} x={inset} y={inset} width={w - inset * 2} height={h - inset * 2}
        rx={Math.max(0, radius - inset * .65)} fill="none" stroke={borderColor} strokeWidth={stroke * (step > 2 ? .48 : 1)} />
    })}
  </>
}

function Arrow({ node }: { node: NodeOf<'arrow'> }) {
  const { d, rotate } = resolveArrowGeometry(node.style, node.direction)
  return <g transform={'scale(' + node.width / 100 + ' ' + node.height / 100 + ')'}
    shapeRendering={node.style === 'minecraft' ? 'crispEdges' : undefined}>
    <path fill={node.color} transform={rotate === undefined ? undefined : 'rotate(' + rotate + ' 50 50)'} d={d} />
  </g>
}

function TextLayer({ node, doc }: { node: NodeOf<'text'>; doc: SignDocument }) {
  const hasRuby = Boolean(node.ruby)
  const hasSecondary = Boolean(node.secondary)
  const font = fontFamily(node.font, doc.standard, doc.renderTheme)
  const stroke = node.outline === 'auto' ? contrastOutline(node.color) : node.outline

  if (node.vertical) {
    const chars = Array.from(node.content.replace(/\s+/g, ''))
    const step = Math.min(node.fontSize * 1.15, (node.height * 0.92) / Math.max(1, chars.length))
    const vSize = Math.min(node.fontSize, step * 0.92, node.width * 0.85)
    const startY = (node.height - step * chars.length) / 2 + vSize * 0.82
    return <g fontFamily={font} fontSize={vSize} textAnchor="middle" fill={node.color}
      fontWeight={node.bold ? 700 : 400} stroke={stroke} strokeWidth={stroke ? Math.max(1, vSize / 15) : undefined} paintOrder="stroke">
      {chars.map((char, idx) => (
        <text key={idx} x={node.width / 2} y={startY + idx * step}>{char}</text>
      ))}
    </g>
  }

  const factor = hasRuby && hasSecondary ? 1.88 : hasSecondary || hasRuby ? 1.62 : 1.01
  const size = Math.min(node.fontSize, node.height / factor)
  const anchor = ({ left: 'start', center: 'middle', right: 'end' } as const)[node.align]
  const x = node.align === 'left' ? 0 : node.align === 'center' ? node.width / 2 : node.width
  const primary = node.content.split('\n')
  const baseline = hasRuby ? size * 1.24 : size * .88
  const lineHeight = node.lineHeight ?? 1.16
  const decoration = [node.underline ? 'underline' : '', node.strikethrough ? 'line-through' : ''].filter(Boolean).join(' ') || undefined
  const spacing = node.letterSpacing ?? 0
  const lines = node.runs?.length && primary.length === 1 ? (
    <text x={x} y={baseline}>{node.runs.map((run, index) =>
      <tspan key={index} fill={run.color} fontWeight={run.bold === undefined ? undefined : run.bold ? 700 : 400}
        fontStyle={run.italic === undefined ? undefined : run.italic ? 'italic' : 'normal'}
        textDecoration={[run.underline ? 'underline' : '', run.strikethrough ? 'line-through' : ''].filter(Boolean).join(' ') || undefined}>
        {run.text}
      </tspan>)}</text>
  ) : primary.map((line, index) => {
    const estWidth = Array.from(line).reduce((width, character) => width + (character.codePointAt(0)! > 0x2ff ? 1 : .58), 0) * size
      + Math.max(0, line.length - 1) * Math.max(0, spacing)
    const fit = Math.min(1, node.width / Math.max(1, estWidth))
    return <text key={index} x={x} y={baseline + index * lineHeight * size} fontSize={size * fit}>{line}</text>
  })
  return <g fontFamily={font} fontSize={size} textAnchor={anchor} fill={node.color} fontWeight={node.bold ? 700 : 400}
    fontStyle={node.italic ? 'italic' : 'normal'} letterSpacing={node.letterSpacing} textDecoration={decoration}>
    {node.shadow && <g transform={'translate(' + size * .05 + ' ' + size * .06 + ')'} fill="#111111" opacity=".62">{lines}</g>}
    {hasRuby && <text x={x} y={size * .31} fontSize={size * .27} fontWeight={600} letterSpacing={spacing * 0.45}>{node.ruby}</text>}
    <g stroke={stroke} strokeWidth={stroke ? Math.max(1, size / 15) : undefined} paintOrder="stroke" strokeLinejoin="round">{lines}</g>
    {hasSecondary && <text x={x} y={baseline + size * ((primary.length - 1) * lineHeight + (hasRuby ? .54 : .62))}
      fontSize={Math.min(size * .45, node.width / Math.max(1, node.secondary!.length * .54))}
      fontWeight={doc.standard === 'mtr' ? 600 : 500} letterSpacing={0}
      fontFamily={doc.standard === 'mtr' && doc.renderTheme === 'modern' ? mtrLatin : font}>{node.secondary}</text>}
  </g>
}

function BadgeLayer({ node, doc, uid }: { node: NodeOf<'badge'>; doc: SignDocument; uid: string }) {
  const { width: w, height: h, kind, label, detail, color, background, accent } = node
  const font = fontFamily('', doc.standard, doc.renderTheme)
  const clipId = uid + '-badge-' + node.id.replace(/[^a-z\d-]/gi, '')

  // 1. GB 5768 Speed limit, end-of-limit, min-speed, height-limit, weight-limit & MTR circular platform badges
  if (kind === 'gb-width-limit' || kind === 'gb-axle-limit') {
    const sw = Math.min(w, h) * .1
    const widthLimit = kind === 'gb-width-limit'
    const size = Math.min(h * .38, w * .55 / Math.max(1, Array.from(label).length * .65))
    return <g fontFamily={font} textAnchor="middle" fontWeight={800} fill={color}>
      <ellipse cx={w / 2} cy={h / 2} rx={(w - sw) / 2} ry={(h - sw) / 2} fill={background} stroke={accent ?? GB_COLORS.red} strokeWidth={sw} />
      {widthLimit
        ? <path d="M12 40L25 50L12 60Z M88 40L75 50L88 60Z" transform={`scale(${w / 100} ${h / 100})`} />
        : <path d="M29 62H71V68H29Z M26 56H35V76H26Z M65 56H74V76H65Z" transform={`scale(${w / 100} ${h / 100})`} />}
      <text x={w / 2} y={h * (widthLimit ? .5 : .43) + size * .35} fontSize={size}>{label}</text>
    </g>
  }

  if (kind === 'gb-limit' || kind === 'gb-weight-limit') {
    const sw = Math.min(w, h) * 0.105
    const textSize = Math.min(h * 0.44, w / Math.max(1.5, label.length * 0.6))
    return <g fontFamily={font} fontWeight={800} textAnchor="middle">
      <ellipse cx={w / 2} cy={h / 2} rx={w / 2 - sw / 2} ry={h / 2 - sw / 2} fill={background} stroke={accent ?? '#d6000f'} strokeWidth={sw} />
      <text x={w / 2} y={h / 2 + textSize * 0.35} fill={color} fontSize={textSize}>{label}</text>
    </g>
  }

  if (kind === 'gb-height-limit') {
    const sw = Math.min(w, h) * 0.105
    const r = Math.min(w, h) / 2 - sw
    const textSize = Math.min(h * 0.36, w / Math.max(1.8, label.length * 0.62))
    const triW = r * 0.28
    const triH = r * 0.24
    return <g fontFamily={font} fontWeight={800} textAnchor="middle">
      <ellipse cx={w / 2} cy={h / 2} rx={w / 2 - sw / 2} ry={h / 2 - sw / 2} fill={background} stroke={accent ?? '#d6000f'} strokeWidth={sw} />
      <path fill="#171717" d={`M${w / 2 - triW} ${sw + 4} H${w / 2 + triW} L${w / 2} ${sw + 4 + triH} Z`} />
      <path fill="#171717" d={`M${w / 2 - triW} ${h - sw - 4} H${w / 2 + triW} L${w / 2} ${h - sw - 4 - triH} Z`} />
      <text x={w / 2} y={h / 2 + textSize * 0.35} fill={color} fontSize={textSize}>{label}</text>
    </g>
  }

  if (kind === 'gb-end-limit') {
    const sw = Math.min(w, h) * 0.045
    const textSize = Math.min(h * 0.44, w / Math.max(1.5, label.length * 0.6))
    return <g fontFamily={font} fontWeight={800} textAnchor="middle">
      <defs>
        <clipPath id={clipId}>
          <ellipse cx={w / 2} cy={h / 2} rx={w / 2 - sw} ry={h / 2 - sw} />
        </clipPath>
      </defs>
      <ellipse cx={w / 2} cy={h / 2} rx={w / 2 - sw / 2} ry={h / 2 - sw / 2} fill="#ffffff" stroke="#171717" strokeWidth={sw} />
      <text x={w / 2} y={h / 2 + textSize * 0.35} fill="#888c94" fontSize={textSize}>{label}</text>
      <g clipPath={'url(#' + clipId + ')'} stroke="#171717" strokeWidth={Math.min(w, h) * 0.018}>
        {[-2, -1, 0, 1, 2].map((i) => {
          const off = i * Math.min(w, h) * 0.04
          return <line key={i} x1={w * 0.12 + off} y1={h * 0.88 + off} x2={w * 0.88 + off} y2={h * 0.12 + off} />
        })}
      </g>
    </g>
  }

  if (kind === 'gb-min-speed' || kind === 'mtr-platform-circle') {
    const sw = Math.min(w, h) * 0.04
    const textSize = Math.min(h * (kind === 'mtr-platform-circle' ? 0.56 : 0.46), w / Math.max(1.3, label.length * 0.58))
    return <g fontFamily={kind === 'mtr-platform-circle' && doc.renderTheme !== 'minecraft' ? mtrLatin : font} fontWeight={800} textAnchor="middle">
      <ellipse cx={w / 2} cy={h / 2} rx={w / 2} ry={h / 2} fill={background} />
      {accent && <ellipse cx={w / 2} cy={h / 2} rx={w / 2 - sw * 1.4} ry={h / 2 - sw * 1.4} fill="none" stroke={accent} strokeWidth={sw} />}
      <text x={w / 2} y={h / 2 + textSize * 0.35} fill={color} fontSize={textSize}>{label}</text>
    </g>
  }

  // 2. GB 5768 Expressway Route Shield (flush red/yellow top banner inside crisp white border)
  if (kind === 'gb-expressway') {
    const bw = Math.max(2, Math.min(w, h) * 0.042)
    const r = Math.min(w, h) * 0.1
    const topH = h * 0.34
    const topBarColor = accent ?? '#d6000f'
    const topTextColor = contrastOutline(topBarColor) === '#151515' ? '#171717' : '#ffffff'
    const numSize = Math.min(h * 0.44, (w - bw * 4) / Math.max(1.2, label.length * 0.6))
    const detailText = detail || '国家高速'
    const topFontSize = Math.min(topH * 0.56, (w - bw * 4) / Math.max(2, detailText.length * 1.05))
    return <g fontFamily={font} fontWeight={700} textAnchor="middle">
      <defs>
        <clipPath id={clipId}>
          <rect x={bw} y={bw} width={w - bw * 2} height={h - bw * 2} rx={Math.max(0, r - bw * 0.5)} />
        </clipPath>
      </defs>
      <rect x={bw / 2} y={bw / 2} width={w - bw} height={h - bw} rx={r} fill={background} stroke="#ffffff" strokeWidth={bw} />
      <g clipPath={'url(#' + clipId + ')'}>
        <rect x={0} y={0} width={w} height={topH} fill={topBarColor} />
        <text x={w / 2} y={topH * 0.72} fill={topTextColor} fontSize={topFontSize} letterSpacing={topFontSize * 0.08}>{detailText}</text>
      </g>
      <text x={w / 2} y={topH + (h - topH) * 0.52 + numSize * 0.34} fill={color} fontSize={numSize}>{label}</text>
    </g>
  }

  // 3. GB 5768 National / Provincial / County Road Shields (G104 red, S201 yellow, X001 white)
  if (kind === 'gb-national' || kind === 'gb-provincial' || kind === 'gb-county' || kind === 'gb-road') {
    const bg = kind === 'gb-national' ? '#c8102e' : kind === 'gb-provincial' ? '#f5c400' : kind === 'gb-county' ? '#ffffff' : background
    const fg = kind === 'gb-national' ? '#ffffff' : kind === 'gb-provincial' || kind === 'gb-county' ? '#171717' : color
    const borderCol = kind === 'gb-national' ? '#ffffff' : '#171717'
    const bw = Math.max(2, Math.min(w, h) * 0.055)
    const r = Math.min(w, h) * 0.14
    const numSize = Math.min(h * 0.62, (w - bw * 4) / Math.max(1.5, label.length * 0.62))
    return <g fontFamily={font} fontWeight={800} textAnchor="middle">
      <rect x={bw / 2} y={bw / 2} width={w - bw} height={h - bw} rx={r} fill={bg} stroke={borderCol} strokeWidth={bw} />
      <text x={w / 2} y={h / 2 + numSize * 0.35} fill={fg} fontSize={numSize}>{label}</text>
    </g>
  }

  // 4. GB 5768 Expressway Exit Tag (small "出口" + bold large exit number)
  if (kind === 'gb-exit') {
    const bw = Math.max(2, Math.min(w, h) * 0.055)
    const r = Math.min(w, h) * 0.14
    const prefix = detail || '出口'
    const prefixSize = Math.min(h * 0.44, w * 0.2)
    const numSize = Math.min(h * 0.66, (w * 0.54) / Math.max(1, label.length * 0.58))
    return <g fontFamily={font} fontWeight={700}>
      <rect x={bw / 2} y={bw / 2} width={w - bw} height={h - bw} rx={r} fill={background} stroke="#ffffff" strokeWidth={bw} />
      <text x={w * 0.27} y={h / 2 + prefixSize * 0.34} fill={color} fontSize={prefixSize} textAnchor="middle">{prefix}</text>
      <text x={w * 0.68} y={h / 2 + numSize * 0.35} fill={color} fontSize={numSize} fontWeight={800} textAnchor="middle">{label}</text>
    </g>
  }

  // 5. JR East Authentic Station Number Code (thick colored outer frame, crisp white interior, black JY + big 01)
  if (kind === 'jr-station-code') {
    if (node.threeLetter?.trim()) {
      const size = Math.min(w, h / 1.24)
      return <JrStationCode x={(w - size) / 2} y={(h - size * 1.24) / 2} size={size}
        prefix={label} number={detail || '01'} color={accent ?? '#008c3c'} threeLetter={node.threeLetter} />
    }
    const frameW = Math.min(w, h) * 0.115
    const r = Math.min(w, h) * 0.14
    const codeText = label
    const numText = detail || '01'
    const codeSize = Math.min(h * 0.23, (w - frameW * 2.5) / Math.max(1.5, codeText.length * 0.68))
    const numSize = Math.min(h * 0.42, (w - frameW * 2.5) / Math.max(1.5, numText.length * 0.62))
    return <g fontFamily={font} fontWeight={800} textAnchor="middle">
      <rect x={frameW / 2} y={frameW / 2} width={w - frameW} height={h - frameW} rx={r}
        fill={background} stroke={accent ?? '#008c3c'} strokeWidth={frameW} />
      <text x={w / 2} y={h * 0.34} fill={color} fontSize={codeSize} letterSpacing={codeSize * 0.04}>{codeText}</text>
      <text x={w / 2} y={h * 0.78} fill={color} fontSize={numSize}>{numText}</text>
    </g>
  }

  // 6. Shanghai Metro Line Block (large colored square with number + "号线 / Line N" or clean line number)
  if (kind === 'sh-line-block') {
    const r = Math.min(w, h) * 0.14
    const hasSub = Boolean(detail)
    const numSize = Math.min(h * (hasSub ? 0.56 : 0.68), (w * 0.88) / Math.max(1, label.length * 0.62))
    return <g fontFamily={font} fontWeight={800} textAnchor="middle">
      <rect width={w} height={h} rx={r} fill={background} />
      <text x={w / 2} y={hasSub ? h * 0.54 : h / 2 + numSize * 0.35} fill={color} fontSize={numSize}>{label}</text>
      {hasSub && <text x={w / 2} y={h * 0.85} fill={color} fontSize={Math.min(h * 0.19, w / Math.max(3, detail!.length * 0.72))} fontWeight={650}>{detail}</text>}
    </g>
  }

  // 7. Hong Kong MTR Exit Badge (classic bold yellow fill with black letter + compact digit, or custom fill)
  if (kind === 'mtr-exit') {
    const r = Math.min(w, h) * 0.09
    const match = /^([A-Za-z]+)(\d*)$/.exec(label.trim())
    if (match && match[2]) {
      const letter = match[1]
      const digits = match[2]
      const letterSize = Math.min(h * 0.68, w * 0.52)
      const digitSize = letterSize * 0.74
      return <g fontFamily={doc.renderTheme === 'minecraft' ? font : mtrLatin} fontWeight={800}>
        <rect width={w} height={h} rx={r} fill={background} stroke={accent} strokeWidth={accent && accent !== background ? h * 0.045 : undefined} />
        <text x={w * 0.44} y={h / 2 + letterSize * 0.35} fill={color} fontSize={letterSize} textAnchor="end">{letter}</text>
        <text x={w * 0.48} y={h / 2 + digitSize * 0.42} fill={color} fontSize={digitSize} textAnchor="start">{digits}</text>
      </g>
    }
    const textSize = Math.min(h * 0.68, w / Math.max(1, label.length * 0.6))
    return <g fontFamily={doc.renderTheme === 'minecraft' ? font : mtrLatin} fontWeight={800} textAnchor="middle">
      <rect width={w} height={h} rx={r} fill={background} stroke={accent} strokeWidth={accent && accent !== background ? h * 0.045 : undefined} />
      <text x={w / 2} y={h / 2 + textSize * 0.35} fill={color} fontSize={textSize}>{label}</text>
    </g>
  }

  // 8. Default badges: metro-line, exit-sign (Shanghai yellow exit), platform (JR platform number)
  const r = kind === 'metro-line' ? h * 0.16 : kind === 'exit-sign' ? h * 0.1 : 0
  const labelUnits = Array.from(label).reduce((units, char) => units + ((char.codePointAt(0) ?? 0) > 0x2ff ? 1 : 0.6), 0)
  const textSize = Math.min(h * (kind === 'platform' ? 0.7 : 0.62), (w * 0.88) / Math.max(1, labelUnits))
  return <g fontFamily={font} fontWeight={800} textAnchor="middle">
    <rect width={w} height={h} rx={r} fill={background} />
    <text x={w / 2} y={h / 2 + textSize * 0.35} fill={color} fontSize={textSize}>{label}</text>
  </g>
}

function StationStripLayer({ node, doc }: { node: NodeOf<'station-strip'>; doc: SignDocument }) {
  const { width: w, height: h, previous, current, next, previousEn, nextEn, lineColor, accentColor, color, variant, transferColors } = node
  const font = fontFamily('', doc.standard, doc.renderTheme)

  // Authentic JR East station sign horizontal band (green/line bar + center square + left/right neighbor arrows)
  if (variant === 'jr-band') {
    const bandY = h * 0.14
    const bandH = h * 0.44
    const centerW = bandH * 1.15
    const arrowTip = bandH * 0.56
    const centerFill = accentColor ?? '#008c3c'
    const textSize = Math.min(w / 25, bandH * 0.5)
    const subSize = Math.min(w / 46, h * 0.18)
    return <g fontFamily={font}>
      {/* Main horizontal band with directional tips */}
      <path fill={lineColor} d={`M0 ${bandY + bandH / 2} L${arrowTip} ${bandY} H${w - arrowTip} L${w} ${bandY + bandH / 2} L${w - arrowTip} ${bandY + bandH} H${arrowTip} Z`} />
      {/* Thin top accent stripe when line color differs from JR East green */}
      <rect x={arrowTip} y={bandY} width={w - arrowTip * 2} height={bandH * 0.2} fill={centerFill} opacity={0.92} />
      {/* Center highlighted station block */}
      <rect x={(w - centerW) / 2} y={bandY - bandH * 0.1} width={centerW} height={bandH * 1.2} rx={3} fill={centerFill} stroke="#ffffff" strokeWidth={2.5} />
      {/* Previous & Next station labels inside/beside band */}
      <text x={arrowTip + 18} y={bandY + bandH * 0.72} fill="#111111" fontSize={textSize} fontWeight={700} textAnchor="start">{previous}</text>
      <text x={w - arrowTip - 18} y={bandY + bandH * 0.72} fill="#111111" fontSize={textSize} fontWeight={700} textAnchor="end">{next}</text>
      {previousEn && <text x={arrowTip + 18} y={bandY + bandH + subSize * 1.25} fill={color} fontSize={subSize} fontWeight={600} textAnchor="start">{previousEn}</text>}
      {nextEn && <text x={w - arrowTip - 18} y={bandY + bandH + subSize * 1.25} fill={color} fontSize={subSize} fontWeight={600} textAnchor="end">{nextEn}</text>}
      {transferColors?.map((transfer, index) => (
        <circle key={index} cx={w / 2 + (index - (transferColors.length - 1) / 2) * h * 0.22} cy={h * 0.86} r={h * 0.075} fill={transfer} />
      ))}
    </g>
  }

  // Urban Metro platform progress strip
  const y = h * .52
  const barH = h * .18
  const fontSize = Math.min(w / 24, h * .23)
  return <g fontFamily={font} fill={color} fontSize={fontSize} fontWeight={700}>
    <path fill={lineColor} d={`M0 ${y} L${w * .035} ${y - barH} H${w * .965} L${w} ${y} L${w * .965} ${y + barH} H${w * .035} Z`} />
    {[previous, current, next].map((station, index) => {
      const x = w * (.18 + index * .32)
      const isCurrent = index === 1
      return <g key={index}>
        <circle cx={x} cy={y} r={h * (isCurrent ? .145 : .095)} fill={isCurrent ? lineColor : '#ffffff'}
          stroke={isCurrent ? '#ffffff' : lineColor} strokeWidth={h * (isCurrent ? .045 : .038)} />
        {isCurrent && <circle cx={x} cy={y} r={h * .055} fill="#ffffff" />}
        <text x={x} y={h * .24} textAnchor="middle" fontWeight={isCurrent ? 800 : 600}>{station}</text>
      </g>
    })}
    {transferColors?.map((transfer, index) =>
      <circle key={index} cx={w / 2 + (index - (transferColors.length - 1) / 2) * h * .21} cy={h * .86} r={h * .072} fill={transfer} />)}
  </g>
}

function Layer({ node, doc, uid }: { node: SceneNode; doc: SignDocument; uid: string }) {
  const { width: w, height: h } = node
  switch (node.type) {
    case 'text': return <TextLayer node={node} doc={doc} />
    case 'arrow': return <Arrow node={node} />
    case 'shape': {
      const { color, stroke, strokeWidth } = node
      if (node.kind === 'path') return <path d={node.path} transform={`scale(${w / 100} ${h / 100})`} fill={color}
        stroke={stroke} strokeWidth={strokeWidth} vectorEffect="non-scaling-stroke" />
      if (node.kind === 'ellipse') return <ellipse cx={w / 2} cy={h / 2} rx={w / 2} ry={h / 2} fill={color} stroke={stroke} strokeWidth={strokeWidth} />
      if (node.kind === 'triangle') return <path d={'M' + w / 2 + ' 0L' + w + ' ' + h + 'H0Z'} fill={color} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />
      if (node.kind === 'inverted-triangle') return <path d={'M0 0H' + w + 'L' + w / 2 + ' ' + h + 'Z'} fill={color} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />
      if (node.kind === 'octagon') {
        const c = 0.2929
        const pts = [
          [w * c, 0], [w * (1 - c), 0], [w, h * c], [w, h * (1 - c)],
          [w * (1 - c), h], [w * c, h], [0, h * (1 - c)], [0, h * c],
        ].map(([px, py]) => `${px},${py}`).join(' ')
        return <polygon points={pts} fill={color} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />
      }
      if (node.kind === 'double-border') {
        const r = node.radius ?? 18
        const sw = Math.max(3, Math.min(w, h) * 0.015)
        const bCol = stroke ?? '#ffffff'
        return <g>
          <rect width={w} height={h} rx={r} fill={color} />
          <rect x={sw * 1.2} y={sw * 1.2} width={w - sw * 2.4} height={h - sw * 2.4} rx={Math.max(0, r - sw * 0.8)}
            fill="none" stroke={bCol} strokeWidth={sw} />
          <rect x={sw * 2.75} y={sw * 2.75} width={w - sw * 5.5} height={h - sw * 5.5} rx={Math.max(0, r - sw * 1.8)}
            fill="none" stroke={bCol} strokeWidth={sw * 0.48} />
        </g>
      }
      if (node.kind === 'line') return <line x1={w < h ? w / 2 : 0} x2={w < h ? w / 2 : w} y1={w < h ? 0 : h / 2} y2={w < h ? h : h / 2}
        stroke={stroke ?? color} strokeWidth={strokeWidth ?? Math.min(w, h)} strokeDasharray={node.dashed ? '15 12' : undefined} />
      return <rect width={w} height={h} rx={node.radius} fill={color} stroke={stroke} strokeWidth={strokeWidth} />
    }
    case 'badge': return <BadgeLayer node={node} doc={doc} uid={uid} />
    case 'station-strip': return <StationStripLayer node={node} doc={doc} />
    case 'pictogram': {
      const item = pictogramsById.get(node.symbol)
      const size = Math.min(w, h)
      const padding = node.frame === 'none' ? 0 : size * .16
      const inner = Math.max(1, size - padding * 2)
      const scale = inner / 100
      return <g>
        {node.frame === 'circle' && <ellipse cx={w / 2} cy={h / 2} rx={w / 2} ry={h / 2} fill={node.background ?? '#000000'} />}
        {node.frame === 'square' && <rect width={w} height={h} rx={size * .14} fill={node.background ?? '#000000'} />}
        {item && <g transform={`translate(${(w - inner) / 2 + (node.mirror ? inner : 0)} ${(h - inner) / 2}) scale(${node.mirror ? -scale : scale} ${scale})`} fill={node.color}>
          {item.paths.map((entry, index) => (
            <path key={index} d={entry.d} fillRule={entry.fillRule} opacity={entry.opacity} />
          ))}
        </g>}
      </g>
    }
    case 'image': return <image href={node.source} width={w} height={h} preserveAspectRatio="xMidYMid meet" />
    case 'mc-pattern': {
      const rectangles = resolvePattern(node.pattern)?.rectangles ?? []
      const shade = node.outline === 'auto' ? contrastOutline(node.color) : node.outline
      const draw = (outline: boolean) => rectangles.map(([x, y, right, bottom], index) =>
        <rect key={index} x={x - (outline ? .23 : 0)} y={y - (outline ? .23 : 0)}
          width={right - x + (outline ? .46 : 0)} height={bottom - y + (outline ? .46 : 0)} />)
      return <g transform={'scale(' + w / 7 + ' ' + h / 7 + ')'} shapeRendering="crispEdges">
        {shade && <g fill={shade}>{draw(true)}</g>}<g fill={node.color}>{draw(false)}</g>
      </g>
    }
  }
}

export function nodeRotation(node: SceneNode) {
  return 'rotate(' + node.rotation + ' ' + node.width / 2 + ' ' + node.height / 2 + ')'
}

export function SignSvgRenderer({ doc, svgRef }: { doc: SignDocument; svgRef?: Ref<SVGSVGElement> }) {
  const uid = 'sign' + useId().replace(/[^a-z\d-]/gi, '')
  const { width, height } = canvasSize(doc)
  return <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" viewBox={'0 0 ' + doc.width + ' ' + doc.height}
    width={width} height={height} preserveAspectRatio="none" role="img" aria-label={doc.name}
    style={doc.renderTheme === 'minecraft' ? { imageRendering: 'pixelated' } : undefined}>
    <title>{doc.name}</title>
    <Board doc={doc} uid={uid} />
    {doc.nodes.filter((node) => node.visible).map((node) =>
      <g key={node.id} transform={'translate(' + node.x + ' ' + node.y + ') ' + nodeRotation(node)} opacity={node.opacity}>
        <Layer node={node} doc={doc} uid={uid} />
      </g>)}
  </svg>
}
