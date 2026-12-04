import type { PointerEvent, Ref } from 'react'
import { fontFamily, mtrLatin } from '../../assets/fonts'
import { pictogramsById } from '../../assets/pictograms'
import { contrastOutline } from '../../renderer/SignSvgRenderer'
import { resolveArrowGeometry } from '../../standards/arrows'
import {
  jrTrainTypes, signThemeLabels, type MainSignBlock, type MainSignDoc, type MainSignFace, type SignThemeMode, type TransitSystem,
} from '../types/studio'
import { C, shLineBoxRatio } from '../../standards/helpers'
import { findLine } from '../data/stationDatabase'
import { JrStationCode } from '../components/JrStationCode'
import { computeFaceLayout, measureBlockWidth, shExitMetrics, shLineBadgeMetrics, textWidthEstimate, transferWalkLabel } from './layoutEngine'

function systemToStandard(system: TransitSystem) {
  return system === 'shanghai' ? 'shanghai-metro' : system === 'beijing' ? 'shanghai-metro' : system
}

export function BlockSvg({
  item, width, height, fg, subFg, dividerColor, system, pixel = false, shExitInk,
}: {
  item: MainSignBlock
  width: number
  height: number
  fg: string
  subFg: string
  dividerColor: string
  system: TransitSystem
  pixel?: boolean
  shExitInk?: string
}) {
  const k = item.kind
  const std = systemToStandard(system)
  const font = fontFamily('', std, pixel ? 'minecraft' : 'modern', system === 'beijing' ? 'beijing' : undefined)
  const fit = (value: string, space: number, size: number) => size * Math.min(1, space / textWidthEstimate(value, size))

  switch (k.type) {
    case 'arrow': {
      const arrowStd = systemToStandard(k.system)
      const { d, rotate } = resolveArrowGeometry(pixel ? 'minecraft' : arrowStd, k.dir)
      const size = k.system === 'shanghai' && !pixel ? Math.min(width, height * 0.82) : Math.min(width, height) * 0.86
      const ox = (width - size) / 2
      const oy = (height - size) / 2
      return <g transform={`translate(${ox} ${oy}) scale(${size / 100})`}>
        <path fill={shExitInk ?? fg} transform={rotate === undefined ? undefined : `rotate(${rotate} 50 50)`} d={d} />
      </g>
    }

    case 'facility': {
      const pic = pictogramsById.get(k.symbolId)
      const size = Math.min(width, height) * 0.88
      const ox = (width - size) / 2
      const oy = (height - size) / 2
      const pad = k.frame === 'none' ? 0 : size * 0.16
      const inner = Math.max(1, size - pad * 2)
      const frameFill = k.frame === 'color-square' ? (k.bgColor ?? '#0071ce') : 'none'
      const glyphColor = k.frame === 'color-square' ? '#ffffff' : fg
      return <g transform={`translate(${ox} ${oy})`}>
        {k.frame !== 'none' && <rect width={size} height={size} rx={size * 0.14} fill={frameFill}
          stroke={k.frame === 'square' ? fg : undefined} strokeWidth={k.frame === 'square' ? Math.max(2, size * 0.05) : undefined} />}
        {pic && <g transform={`translate(${pad} ${pad}) scale(${inner / 100})`} fill={glyphColor}>
          {pic.paths.map((entry, idx) => <path key={idx} d={entry.d} fillRule={entry.fillRule} opacity={entry.opacity} />)}
        </g>}
      </g>
    }

    case 'exit-badge': {
      const h = height * 0.86
      const w = Math.min(width, Math.max(h * 0.88, width * 0.94))
      const ox = (width - w) / 2
      const oy = (height - h) / 2
      if (k.style === 'sh-db-exit') {
        const a = height * 0.82
        const metrics = shExitMetrics(k.code, a)
        const scale = Math.min(1, width / metrics.width)
        const color = shExitInk ?? C.shYellow
        return <g transform={`translate(0 ${(height - a * scale) / 2}) scale(${scale})`} fill={color}>
          <text x={0} y={a * 0.98} fontFamily="Arial, sans-serif" fontSize={a * 1.32}>{k.code}</text>
          <text x={metrics.labelX} y={a * 0.62} fontFamily={font} fontSize={a * 0.57}>出口</text>
          <text x={metrics.labelX} y={a} fontFamily="Arial, sans-serif" fontSize={a * 0.23}>EXIT</text>
        </g>
      }
      if (k.style === 'sh-yellow') {
        const numSize = Math.min(h * 0.62, (w * 0.82) / Math.max(1, k.code.length * 0.6))
        return <g transform={`translate(${ox} ${oy})`} fontFamily={font} fontWeight={800} textAnchor="middle">
          <rect width={w} height={h} rx={h * 0.12} fill="#ffd100" />
          <text x={w / 2} y={h / 2 + numSize * 0.35} fill="#171717" fontSize={numSize}>{k.code}</text>
        </g>
      }
      if (k.style === 'mtr-yellow') {
        const match = /^([A-Za-z]+)(\d*)$/.exec(k.code.trim())
        return <g transform={`translate(${ox} ${oy})`} fontFamily={pixel ? font : mtrLatin} fontWeight={800}>
          <rect width={w} height={h} rx={h * 0.1} fill="#ffd100" />
          {match && match[2] ? <>
            <text x={w * 0.46} y={h * 0.72} fill="#171717" fontSize={h * 0.64} textAnchor="end">{match[1]}</text>
            <text x={w * 0.5} y={h * 0.74} fill="#171717" fontSize={h * 0.48} textAnchor="start">{match[2]}</text>
          </> : <text x={w / 2} y={h * 0.72} fill="#171717" fontSize={Math.min(h * 0.64, w * 0.7)} textAnchor="middle">{k.code}</text>}
        </g>
      }
      if (k.style === 'jr-yellow') {
        const fs = Math.min(h * 0.44, (w * 0.84) / Math.max(1, k.code.length * 0.95))
        return <g transform={`translate(${ox} ${oy})`} fontFamily={font} fontWeight={800} textAnchor="middle">
          <rect width={w} height={h} rx={h * 0.1} fill="#f7d117" stroke="#171717" strokeWidth={Math.max(2, h * 0.04)} />
          <text x={w / 2} y={h / 2 + fs * 0.34} fill="#141923" fontSize={fs}>{k.code}</text>
        </g>
      }
      if (k.style === 'bj-long') {
        return <g transform={`translate(${ox} ${oy})`} fontFamily={font} fontWeight={700} textAnchor="middle">
          <rect width={w} height={h} rx={h * 0.12} fill="#ffd100" />
          <text x={w / 2} y={h * 0.56} fill="#171717" fontSize={h * 0.42}>{k.code || '出口'}</text>
          <text x={w / 2} y={h * 0.84} fill="#171717" fontSize={h * 0.22} fontWeight={600}>{k.sub || 'Exit'}</text>
        </g>
      }
      // bj-box
      const fs = Math.min(h * 0.62, w * 0.7)
      return <g transform={`translate(${ox} ${oy})`} fontFamily={font} fontWeight={800} textAnchor="middle">
        <rect x={2} y={2} width={w - 4} height={h - 4} rx={h * 0.1} fill="none" stroke={fg} strokeWidth={Math.max(2.5, h * 0.06)} />
        <text x={w / 2} y={h / 2 + fs * 0.35} fill={fg} fontSize={fs}>{k.code}</text>
      </g>
    }

    case 'line-badge': {
      const h = height * 0.86
      const w = Math.min(width, width * 0.96)
      const ox = (width - w) / 2
      const oy = (height - h) / 2
      const autoText = contrastOutline(k.color) === '#151515' ? '#171717' : '#ffffff'
      const ink = k.textMode === 'light' ? '#ffffff' : k.textMode === 'dark' ? '#171717' : autoText

      if (k.variant === 'jr-code' && k.threeLetter?.trim()) {
        const size = Math.min(w, h / 1.24)
        return <JrStationCode x={(width - size) / 2} y={(height - size * 1.24) / 2}
          size={size} prefix={k.code} number={k.cn || '01'} color={k.color} threeLetter={k.threeLetter} />
      }

      if (k.variant === 'sh-db-line') {
        const a = height * 0.82
        const metrics = shLineBadgeMetrics(k, a)
        const scale = Math.min(1, width / metrics.width)
        const route = findLine('shanghai', k.code)
        let x = 0
        return <g transform={`translate(0 ${(height - a * scale) / 2}) scale(${scale})`} fontFamily={font} fill={fg}>
          {metrics.numbers.map((number, index) => {
            const boxWidth = a * shLineBoxRatio(number)
            const line = findLine('shanghai', number)
            const color = index && line.code === number ? line.color : k.color
            const numberInk = k.textMode && k.textMode !== 'auto' ? ink :
              line.code === number && line.color === color ? (line.darkText ? C.black : C.white) :
              contrastOutline(color) === '#151515' ? C.black : C.white
            const square = <g key={index} transform={`translate(${x} 0)`}>
              <rect width={boxWidth} height={a} fill={color} />
              <text x={boxWidth / 2} y={a * 0.815} fill={numberInk} textAnchor="middle"
                fontFamily="Arial, sans-serif" fontSize={a * 0.9}>{number}</text>
            </g>
            x += boxWidth + a * 0.15
            return square
          })}
          {!metrics.numbers.length && <path d={`M${a * 0.07} 0v${a}`} stroke={fg} strokeWidth={a * 0.015} />}
          {k.code === route.code && route.accent && <>
            <path d={`M${a * 0.09} 0v${a / 2}`} stroke={route.color} strokeWidth={a * 0.08} />
            <path d={`M${a * 0.09} ${a / 2}v${a / 2}`} stroke={route.accent} strokeWidth={a * 0.08} />
          </>}
          <text x={metrics.labelX} y={a * 0.63} fontSize={a * 0.57}>{metrics.cn}</text>
          {metrics.en && <text x={metrics.labelX} y={a} fontFamily="Arial, sans-serif" fontSize={a * 0.23}>{metrics.en}</text>}
        </g>
      }

      if (k.variant === 'jr-code') {
        const fw = Math.max(4, Math.min(w, h) * 0.12)
        return <g transform={`translate(${ox} ${oy})`} fontFamily={font} fontWeight={800} textAnchor="middle">
          <rect x={fw / 2} y={fw / 2} width={w - fw} height={h - fw} rx={h * 0.14} fill="#ffffff" stroke={k.color} strokeWidth={fw} />
          <text x={w / 2} y={h * 0.39} fill="#141923" fontSize={Math.min(h * 0.27, (w - fw * 2.4) / Math.max(1.5, k.code.length * 0.65))}>{k.code}</text>
          <text x={w / 2} y={h * 0.78} fill="#141923" fontSize={Math.min(h * 0.34, (w - fw * 2.4) / Math.max(1.5, (k.cn || '01').length * 0.85))}>{k.cn || '01'}</text>
        </g>
      }

      if (k.variant === 'sh-square') {
        const isNum = /^\d+$/.test(k.code)
        const numSize = Math.min(h * (isNum ? 0.54 : 0.34), (w * 0.86) / Math.max(1, k.code.length * (isNum ? 0.6 : 0.95)))
        return <g transform={`translate(${ox} ${oy})`} fontFamily={font} fontWeight={800} textAnchor="middle">
          <rect width={w} height={h} rx={h * 0.14} fill={k.color} />
          <text x={w / 2} y={isNum ? h * 0.56 : h * 0.52} fill={ink} fontSize={numSize}>{k.code}</text>
          {isNum && <text x={w / 2} y={h * 0.84} fill={ink} fontSize={h * 0.19} fontWeight={650}>号线</text>}
          {!isNum && k.en && <text x={w / 2} y={h * 0.82} fill={ink} fontSize={Math.min(h * 0.17, w / Math.max(4, k.en.length * 0.62))} fontWeight={600}>{k.en}</text>}
        </g>
      }

      if (k.variant === 'mtr-pill') {
        const cnSize = Math.min(h * 0.36, (w * 0.86) / Math.max(2, (k.cn || k.code).length * 1.02))
        const enSize = Math.min(h * 0.21, (w * 0.86) / Math.max(3, (k.en || '').length * 0.56))
        return <g transform={`translate(${ox} ${oy})`} fontFamily={font} fontWeight={700} textAnchor="middle">
          <rect width={w} height={h} rx={h * 0.22} fill={k.color} />
          <text x={w / 2} y={k.en ? h * 0.52 : h / 2 + cnSize * 0.34} fill={ink} fontSize={cnSize}>{k.cn || k.code}</text>
          {k.en && <text x={w / 2} y={h * 0.82} fill={ink} fontSize={enSize} fontFamily={pixel ? font : mtrLatin} fontWeight={600}>{k.en}</text>}
        </g>
      }

      if (k.variant === 'bj-ribbon') {
        const cnSize = Math.min(h * 0.36, (w * 0.86) / Math.max(2, (k.cn || k.code).length * 1.02))
        const enSize = Math.min(h * 0.2, (w * 0.86) / Math.max(3, (k.en || '').length * 0.56))
        return <g transform={`translate(${ox} ${oy})`} fontFamily={font} fontWeight={700} textAnchor="middle">
          <rect width={w} height={h} rx={h * 0.1} fill={k.color} />
          <rect x={0} y={h * 0.86} width={w} height={h * 0.14} fill="rgba(0,0,0,0.18)" />
          <text x={w / 2} y={k.en ? h * 0.5 : h / 2 + cnSize * 0.34} fill={ink} fontSize={cnSize}>{k.cn || k.code}</text>
          {k.en && <text x={w / 2} y={h * 0.78} fill={ink} fontSize={enSize} fontWeight={600}>{k.en}</text>}
        </g>
      }

      // bj-classic: left big number + right 号线/Line X or full line name
      const isNum = /^\d+$/.test(k.code)
      return <g transform={`translate(${ox} ${oy})`} fontFamily={font} fontWeight={700}>
        <rect width={w} height={h} rx={h * 0.1} fill={k.color} />
        {isNum ? <>
          <text x={w * 0.31} y={h * 0.72} fill={ink} fontSize={h * 0.62} fontWeight={800} textAnchor="middle">{k.code}</text>
          <text x={w * 0.54} y={h * 0.48} fill={ink} fontSize={h * 0.28} textAnchor="start">号线</text>
          <text x={w * 0.54} y={h * 0.78} fill={ink} fontSize={h * 0.21} fontWeight={600} textAnchor="start">{k.en || 'Line ' + k.code}</text>
        </> : <>
          <text x={w / 2} y={h * 0.5} fill={ink} fontSize={Math.min(h * 0.36, (w * 0.86) / Math.max(2, (k.cn || k.code).length * 1.02))} textAnchor="middle">{k.cn || k.code}</text>
          {k.en && <text x={w / 2} y={h * 0.8} fill={ink} fontSize={Math.min(h * 0.2, (w * 0.88) / Math.max(3, k.en.length * 0.56))} fontWeight={600} textAnchor="middle">{k.en}</text>}
        </>}
      </g>
    }

    case 'text': {
      const anchor = k.align === 'left' ? 'start' : k.align === 'right' ? 'end' : 'middle'
      const tx = k.align === 'left' ? 4 : k.align === 'right' ? width - 4 : width / 2
      const maxW = Math.max(10, width - 8)
      const fitSize = (str: string, base: number, cjk = true) => {
        if (!str) return base
        const units = Array.from(str).reduce((u, ch) => u + ((ch.codePointAt(0) ?? 0) > 0x2ff ? (cjk ? 1.02 : 0.95) : 0.57), 0)
        return Math.min(base, maxW / Math.max(0.5, units))
      }

      if (shExitInk && (k.layout === '1cn-1en' || k.layout === '2cn-2en')) {
        const a = height * 0.82
        const rows = [[k.cn, k.en], ...(k.layout === '2cn-2en' ? [[k.cn2 ?? '', k.en2 ?? '']] : [])]
        return <g fontFamily={font} textAnchor={anchor} fill={shExitInk}>
          {rows.map(([cn, en], i) => {
            const y = rows.length === 1 ? height * 0.27 : height * 0.09 + i * a * 0.53
            return <g key={i}>
              <text x={tx} y={y + a * 0.285} fontSize={fitSize(cn, a * 0.285)}>{cn}</text>
              <text x={tx} y={y + a * 0.45} fontFamily="Arial, sans-serif" fontSize={fitSize(en, a * 0.115, false)}>{en}</text>
            </g>
          })}
        </g>
      }

      if (k.layout === '2cn-2en') {
        const sCn = fitSize(k.cn, height * 0.27)
        const sCn2 = fitSize(k.cn2 ?? '', height * 0.27)
        const sEn = fitSize(k.en, height * 0.16, false)
        const sEn2 = fitSize(k.en2 ?? '', height * 0.16, false)
        return <g fontFamily={font} textAnchor={anchor}>
          <text x={tx} y={height * 0.3} fill={fg} fontSize={sCn} fontWeight={700}>{k.cn}</text>
          {k.cn2 && <text x={tx} y={height * 0.6} fill={fg} fontSize={sCn2} fontWeight={700}>{k.cn2}</text>}
          {k.en && <text x={tx} y={height * 0.78} fill={subFg} fontSize={sEn} fontWeight={500}>{k.en}</text>}
          {k.en2 && <text x={tx} y={height * 0.95} fill={subFg} fontSize={sEn2} fontWeight={500}>{k.en2}</text>}
        </g>
      }

      if (k.layout === '1cn-2en') {
        const sCn = fitSize(k.cn, height * 0.42)
        const sEn = fitSize(k.en, height * 0.18, false)
        const sEn2 = fitSize(k.en2 ?? '', height * 0.18, false)
        return <g fontFamily={font} textAnchor={anchor}>
          <text x={tx} y={height * 0.48} fill={fg} fontSize={sCn} fontWeight={700}>{k.cn}</text>
          {k.en && <text x={tx} y={height * 0.73} fill={subFg} fontSize={sEn} fontWeight={500}>{k.en}</text>}
          {k.en2 && <text x={tx} y={height * 0.94} fill={subFg} fontSize={sEn2} fontWeight={500}>{k.en2}</text>}
        </g>
      }

      if (k.layout === 'ruby') {
        const sRuby = fitSize(k.ruby ?? '', height * 0.17)
        const sCn = fitSize(k.cn, height * 0.43)
        const sEn = fitSize(k.en, height * 0.21, false)
        return <g fontFamily={font} textAnchor={anchor}>
          {k.ruby && <text x={tx} y={height * 0.22} fill={subFg} fontSize={sRuby} fontWeight={600}>{k.ruby}</text>}
          <text x={tx} y={height * 0.65} fill={fg} fontSize={sCn} fontWeight={700}>{k.cn}</text>
          {k.en && <text x={tx} y={height * 0.91} fill={subFg} fontSize={sEn} fontWeight={500}>{k.en}</text>}
        </g>
      }

      // 1cn-1en default
      const hasEn = Boolean(k.en?.trim())
      const sCn = fitSize(k.cn, height * (hasEn ? 0.47 : 0.56))
      const sEn = fitSize(k.en, height * 0.24, false)
      return <g fontFamily={font} textAnchor={anchor}>
        <text x={tx} y={hasEn ? height * 0.56 : height / 2 + sCn * 0.34} fill={fg} fontSize={sCn} fontWeight={700}>{k.cn}</text>
        {hasEn && <text x={tx} y={height * 0.87} fill={subFg} fontSize={sEn} fontWeight={500}
          fontFamily={system === 'mtr' && !pixel ? mtrLatin : font}>{k.en}</text>}
      </g>
    }

    case 'divider':
      if (k.style === 'line') {
        return <line x1={width / 2} x2={width / 2} y1={height * 0.1} y2={height * 0.9} stroke={shExitInk ?? dividerColor} strokeWidth={Math.max(2, height * 0.02)} />
      }
      return null

    case 'ribbon-tag': {
      const h = height * 0.86
      const oy = (height - h) / 2
      const autoText = contrastOutline(k.color) === '#151515' ? '#171717' : '#ffffff'
      const ink = k.textMode === 'light' ? '#ffffff' : k.textMode === 'dark' ? '#171717' : autoText
      return <g transform={`translate(0 ${oy})`} fontFamily={font} textAnchor="middle">
        <rect width={width} height={h} rx={h * 0.12} fill={k.color} />
        <text x={width / 2} y={k.en ? h * 0.52 : h * 0.64} fill={ink} fontSize={Math.min(h * 0.38, width * 0.78 / Math.max(1, k.label.length))} fontWeight={700}>{k.label}</text>
        {k.en && <text x={width / 2} y={h * 0.82} fill={ink} fontSize={Math.min(h * 0.2, width * 0.86 / Math.max(2, k.en.length * 0.55))} fontWeight={600}>{k.en}</text>}
      </g>
    }

    case 'mtr-platform-circle': {
      const size = Math.min(width, height) * 0.93
      const color = k.color ?? '#0071ce'
      return <g transform={`translate(${width / 2} ${height / 2})`}>
        <circle r={size / 2} fill={color} stroke={fg} strokeWidth={size * 0.04} />
        <text textAnchor="middle" dominantBaseline="central" fontFamily={pixel ? font : mtrLatin} fontSize={fit(k.code, size * 0.75, size * 0.66)}
          fill={contrastOutline(color)} fontWeight={800}>{k.code}</text>
      </g>
    }
    case 'jr-train-type': {
      const service = jrTrainTypes[k.service]
      const color = k.color ?? service?.color ?? '#2e6e52'
      const english = k.en ?? service?.en ?? ''
      const pillHeight = height * 0.65
      const usableWidth = width * 0.81
      return <g fontFamily={font} textAnchor="middle" fontWeight={800} fill={contrastOutline(color)}>
        <rect y={(height - pillHeight) / 2} width={width} height={pillHeight} rx={pillHeight / 2} fill={color} />
        <text x={width / 2} y={height * (english ? 0.43 : 0.5)} dominantBaseline="central"
          fontSize={fit(k.service, usableWidth, height * 0.30)}>{k.service}</text>
        {english && <text x={width / 2} y={height * 0.68} dominantBaseline="central"
          fontSize={fit(english, usableWidth, height * 0.15)}>{english}</text>}
      </g>
    }
    case 'transfer-walk': {
      const label = transferWalkLabel(k, system)
      const color = k.color ?? fg
      return <g fontFamily={font}>
        <rect x={width * 0.025} y={height * 0.30} width={width * 0.95} height={height * 0.40}
          rx={height * 0.08} fill="none" stroke={color} strokeWidth={Math.min(width, height) * 0.02} />
        <text x={width / 2} y={height * 0.5} dominantBaseline="central" textAnchor="middle" fontWeight={700}
          fontSize={fit(label, width * 0.84, height * 0.23)} fill={color}>{label}</text>
      </g>
    }
    case 'vertical-split': {
      const topRatio = k.ratio === 'top-wide' ? 0.6 : k.ratio === 'bottom-wide' ? 0.38 : 0.48
      const botRatio = k.ratio === 'top-wide' ? 0.38 : k.ratio === 'bottom-wide' ? 0.6 : 0.48
      const topH = height * topRatio
      const botH = height * botRatio
      const botY = height - botH
      const gap = Math.round(height * 0.08)

      const renderRow = (rowItems: MainSignBlock[], rowY: number, rowH: number, align: 'left' | 'center' | 'right') => {
        const ws = rowItems.map((child) => measureBlockWidth(child, rowH))
        const natW = ws.reduce((a, b) => a + b, 0) + Math.max(0, ws.length - 1) * gap
        const sc = natW > width && natW > 0 ? width / natW : 1
        const usedW = natW * sc
        let rx = align === 'center' ? (width - usedW) / 2 : align === 'right' ? width - usedW : 0
        return rowItems.map((child, idx) => {
          const cw = ws[idx] * sc
          const el = <g key={child.id} transform={`translate(${rx} ${rowY})`}>
            <BlockSvg item={child} width={cw} height={rowH} fg={fg} subFg={subFg} dividerColor={dividerColor} system={system} pixel={pixel} />
          </g>
          rx += cw + gap * sc
          return el
        })
      }

      return <g>
        {renderRow(k.topItems, 0, topH, k.topAlign)}
        {renderRow(k.bottomItems, botY, botH, k.bottomAlign)}
      </g>
    }

    case 'scale-wrapper': {
      const sc = k.mode === 'ribbon' ? 0.72 : 0.78
      const ch = height * sc
      const cy = k.mode === 'bottom' ? height - ch : (height - ch) / 2
      return <g transform={`translate(0 ${cy})`}>
        <BlockSvg item={k.child} width={width} height={ch} fg={fg} subFg={subFg} dividerColor={dividerColor} system={system} pixel={pixel} />
      </g>
    }

    case 'custom-svg': {
      const h = height * 0.86
      const oy = (height - h) / 2
      return <image href={k.dataUrl} x={0} y={oy} width={width} height={h} preserveAspectRatio="xMidYMid meet" />
    }
  }
}

export function MainSignSvg({
  doc, faceIndex, svgRef, selectedBlockId, draggingBlockId, dropFlatIndex, showDividers = false,
  onSelectBlock, onBlockPointerDown, onToggleDivider,
}: {
  doc: MainSignDoc
  faceIndex?: 0 | 1
  svgRef?: Ref<SVGSVGElement>
  selectedBlockId?: string
  draggingBlockId?: string | null
  dropFlatIndex?: number | null
  showDividers?: boolean
  onSelectBlock?: (blockId: string, groupId: string) => void
  onBlockPointerDown?: (e: PointerEvent<SVGRectElement>, blockId: string, groupId: string, flatIndex: number) => void
  onToggleDivider?: (afterFlatIndex: number) => void
}) {
  const face: MainSignFace = doc.faces[faceIndex ?? doc.activeFaceIndex]
  const theme = signThemeLabels[doc.themeMode as SignThemeMode] ?? signThemeLabels['dark-gray']
  const layout = computeFaceLayout(face, doc.sizePreset)
  const pixel = Boolean(doc.mcPixelMode)
  const exitGroups = new Set(face.groups.filter(({ items }) =>
    items.some(({ kind }) => kind.type === 'exit-badge' && kind.style === 'sh-db-exit')).map(({ id }) => id))
  const exitInk = contrastOutline(theme.bg) === '#151515' ? C.shDark : C.shYellow

  // Compute exact x position of the blue drop-insertion guide bar
  let dropGuideX: number | null = null
  if (dropFlatIndex !== undefined && dropFlatIndex !== null) {
    if (layout.blocks.length === 0) dropGuideX = layout.width / 2
    else if (dropFlatIndex <= 0) dropGuideX = Math.max(12, layout.blocks[0].x - 8)
    else if (dropFlatIndex >= layout.blocks.length) {
      const last = layout.blocks[layout.blocks.length - 1]
      dropGuideX = Math.min(layout.width - 12, last.x + last.width + 8)
    } else {
      const left = layout.blocks[dropFlatIndex - 1]
      const right = layout.blocks[dropFlatIndex]
      dropGuideX = (left.x + left.width + right.x) / 2
    }
  }

  return <svg
    ref={svgRef}
    xmlns="http://www.w3.org/2000/svg"
    viewBox={`0 0 ${layout.width} ${layout.height}`}
    width={layout.width}
    height={layout.height}
    role="img"
    aria-label={doc.name}
    style={pixel ? { imageRendering: 'pixelated' } : undefined}
  >
    <title>{doc.name}</title>
    <rect width={layout.width} height={layout.height} fill={theme.bg} />
    {face.topRibbonColor && <rect width={layout.width} height={layout.topRibbonH} fill={face.topRibbonColor} />}

    {/* Group subtle outlines when divider mode is active */}
    {showDividers && layout.groups.map((pg) => (
      <rect key={'g-' + pg.group.id} x={pg.x - 4} y={pg.y - 4} width={pg.width + 8} height={pg.height + 8}
        rx={6} fill="none" stroke="rgba(63,216,159,0.55)" strokeWidth={1.5} strokeDasharray="5 4" pointerEvents="none" />
    ))}

    {/* Blocks */}
    {layout.blocks.map((pb) => {
      const selected = selectedBlockId === pb.block.id
      const isDragging = draggingBlockId === pb.block.id
      return <g key={pb.block.id} transform={`translate(${pb.x} ${pb.y})`} opacity={isDragging ? 0.42 : 1}>
        <BlockSvg item={pb.block} width={pb.width} height={pb.height}
          fg={theme.fg} subFg={theme.sub} dividerColor={theme.divider} system={doc.system} pixel={pixel}
          shExitInk={exitGroups.has(pb.groupId) ? exitInk : undefined} />
        {(onSelectBlock || onBlockPointerDown) && <rect width={pb.width} height={pb.height} rx={4}
          fill="transparent"
          stroke={selected ? '#3b82f6' : 'transparent'}
          strokeWidth={selected ? 2.5 : 0}
          style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
          onPointerDown={(e) => {
            if (onBlockPointerDown) onBlockPointerDown(e, pb.block.id, pb.groupId, pb.flatIndex)
          }}
          onClick={(e) => { e.stopPropagation(); onSelectBlock?.(pb.block.id, pb.groupId) }} />}
      </g>
    })}

    {/* Live drag-and-drop insertion bar */}
    {dropGuideX !== null && <g pointerEvents="none">
      <line x1={dropGuideX} x2={dropGuideX} y1={layout.contentY - 6} y2={layout.contentY + layout.contentH + 6}
        stroke="#3b82f6" strokeWidth={4} strokeLinecap="round" />
      <circle cx={dropGuideX} cy={layout.contentY - 6} r={5} fill="#3b82f6" />
      <circle cx={dropGuideX} cy={layout.contentY + layout.contentH + 6} r={5} fill="#3b82f6" />
    </g>}

    {/* Central Go +/- group divider connectors */}
    {showDividers && onToggleDivider && layout.dividers.map((div) => (
      <g key={'div-' + div.afterFlatIndex} transform={`translate(${div.x} ${div.y})`} style={{ cursor: 'pointer' }}
        onClick={(e) => { e.stopPropagation(); onToggleDivider(div.afterFlatIndex) }}>
        <line x1={0} x2={0} y1={-layout.contentH * 0.48} y2={layout.contentH * 0.48}
          stroke={div.merged ? '#3fd89f' : '#f59e0b'} strokeWidth={1.5} strokeDasharray={div.merged ? undefined : '4 3'} opacity={0.8} />
        <circle r={13} fill={div.merged ? '#12382b' : '#3a2a10'} stroke={div.merged ? '#3fd89f' : '#f59e0b'} strokeWidth={2} />
        <text y={5} textAnchor="middle" fill={div.merged ? '#3fd89f' : '#fbbf24'} fontSize={16} fontWeight={800}>
          {div.merged ? '−' : '+'}
        </text>
      </g>
    ))}
  </svg>
}
