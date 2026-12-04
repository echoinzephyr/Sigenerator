import type { Ref } from 'react'
import { contrastOutline } from '../../renderer/SignSvgRenderer'
import { resolveArrowGeometry } from '../../standards/arrows'
import { C } from '../../standards/helpers'
import { BlockSvg } from '../mainsign/MainSignSvg'
import { measureBlockWidth } from '../mainsign/layoutEngine'
import { wallSpecMeta, type MainSignBlock, type TransitSystem, type WallSignDoc } from '../types/studio'

export type WallModuleId = 'top' | 'middle' | 'bottom'

function arrowStd(sys: TransitSystem) {
  return sys === 'shanghai' || sys === 'beijing' ? 'shanghai-metro' : sys
}

function renderVerticalStack(
  items: MainSignBlock[],
  x: number,
  y: number,
  w: number,
  h: number,
  fg: string,
  subFg: string,
  dividerColor: string,
  system: TransitSystem,
) {
  if (!items.length) return null
  const gap = Math.min(12, h / (items.length * 4))
  const slotH = Math.min(92, (h - gap * (items.length - 1)) / items.length)
  const totalH = slotH * items.length + gap * Math.max(0, items.length - 1)
  let cy = y + (h - totalH) / 2
  return items.map((item) => {
    const natW = measureBlockWidth(item, slotH)
    const bw = Math.min(w, natW)
    const bx = x + (w - bw) / 2
    const node = <g key={item.id} transform={`translate(${bx} ${cy})`}>
      <BlockSvg item={item} width={bw} height={slotH} fg={fg} subFg={subFg} dividerColor={dividerColor} system={system} />
    </g>
    cy += slotH + gap
    return node
  })
}

function renderHorizontalRow(
  items: MainSignBlock[],
  x: number,
  y: number,
  w: number,
  h: number,
  fg: string,
  subFg: string,
  dividerColor: string,
  system: TransitSystem,
  shExitInk?: string,
  align: 'left' | 'center' | 'right' = 'center',
) {
  if (!items.length) return null
  const gap = 12
  const slotH = Math.min(76, h * 0.68)
  const ws = items.map((item) => measureBlockWidth(item, slotH))
  const totalNatural = ws.reduce((a, b) => a + b, 0) + gap * Math.max(0, items.length - 1)
  const sc = totalNatural > w && totalNatural > 0 ? w / totalNatural : 1
  const usedW = totalNatural * sc
  const slack = w - usedW
  let cx = x + (align === 'center' ? slack / 2 : align === 'right' ? slack : 0)
  const cy = y + (h - slotH * sc) / 2
  return items.map((item, idx) => {
    const bw = ws[idx] * sc
    const bh = slotH * sc
    const node = <g key={item.id} transform={`translate(${cx} ${cy})`}>
      <BlockSvg item={item} width={bw} height={bh} fg={fg} subFg={subFg} dividerColor={dividerColor} system={system} shExitInk={item.kind.type === 'exit-badge' ? shExitInk : undefined} />
    </g>
    cx += bw + gap * sc
    return node
  })
}

export function WallSignSvg({
  doc, svgRef, activeModule, onSelectModule,
}: {
  doc: WallSignDoc
  svgRef?: Ref<SVGSVGElement>
  activeModule?: WallModuleId
  onSelectModule?: (mod: WallModuleId) => void
}) {
  const { width, height } = wallSpecMeta[doc.spec]
  const themeInk = contrastOutline(doc.themeColor) === '#151515' ? '#171717' : '#ffffff'
  const themeSub = themeInk === '#ffffff' ? 'rgba(255,255,255,0.82)' : 'rgba(23,23,23,0.72)'
  const arrowGeo = resolveArrowGeometry(arrowStd(doc.system), doc.topArrow)

  if (doc.spec === 'sh-db-strip') {
    const lowerHeight = 84
    const upperHeight = height - lowerHeight
    const lowerInk = doc.darkLowerStrip ? C.white : C.shDark
    const arrowOnRight = doc.topArrow === 'right' || doc.topArrow.endsWith('-right')
    const zones = [
      { id: 'top', x: arrowOnRight ? width - 150 : 0, y: 0, width: 150, height: upperHeight, label: '方向' },
      { id: 'middle', x: arrowOnRight ? 0 : 150, y: 0, width: width - 150, height: upperHeight, label: '主信息区' },
      { id: 'bottom', x: 0, y: upperHeight, width, height: lowerHeight, label: '出口设施' },
    ] as const
    return <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${width} ${height}`} width={width} height={height} role="img" aria-label={doc.name}>
      <title>{doc.name}</title>
      <rect width={width} height={height} fill={C.white} />
      <rect y={upperHeight} width={width} height={lowerHeight} fill={doc.darkLowerStrip ? C.shDark : C.white} />
      <path d={`M0 1H${width} M0 ${height - 1}H${width}`} fill="none" stroke={C.shDark} strokeWidth={2} />
      <g transform={`translate(${zones[0].x + 32} 42) scale(0.86)`}>
        <path d={arrowGeo.d} fill={C.shDark} transform={arrowGeo.rotate === undefined ? undefined : `rotate(${arrowGeo.rotate} 50 50)`} />
      </g>
      {renderHorizontalRow(doc.middleBlocks, zones[1].x + 25, 4, width - 200, upperHeight - 8,
        C.shDark, C.shDark, C.shDark, doc.system, undefined, arrowOnRight ? 'right' : 'left')}
      {renderHorizontalRow(doc.bottomBlocks, 28, upperHeight, width - 56, lowerHeight, lowerInk, lowerInk, lowerInk,
        doc.system, doc.darkLowerStrip ? C.shYellow : C.shDark)}
      {onSelectModule && zones.map(({ id, label, ...bounds }) => <rect key={id} {...bounds} aria-label={label}
        fill="transparent" stroke={activeModule === id ? '#3b82f6' : undefined} strokeWidth={2}
        style={{ cursor: 'pointer' }} onClick={() => onSelectModule(id)} />)}
    </svg>
  }

  const isTall = doc.spec === 'tall'
  const isShortColor = doc.spec === 'short-color'

  const topH = isTall ? 210 : 155
  const midH = isTall ? 400 : 215
  const botH = height - topH - midH

  const topBg = isShortColor ? doc.themeColor : isTall ? doc.themeColor : '#ffffff'
  const topFg = isShortColor || isTall ? themeInk : '#17202a'

  const midBg = isShortColor ? doc.themeColor : '#ffffff'
  const midFg = isShortColor ? themeInk : '#17202a'
  const midSub = isShortColor ? themeSub : '#4b5563'

  const botBg = isShortColor ? 'rgba(0,0,0,0.22)' : doc.system === 'shanghai' ? C.shDark : '#1f242c'
  const botFg = '#ffffff'
  const botSub = '#cdd3de'

  const arrowSize = isTall ? 116 : 86
  const arrowX = (width - arrowSize) / 2
  const arrowY = (topH - arrowSize) / 2 + (doc.spec === 'short-white' ? 8 : 0)

  const zones: { id: WallModuleId; y: number; h: number; label: string }[] = [
    { id: 'top', y: 0, h: topH, label: '模块 1 · 顶部方向' },
    { id: 'middle', y: topH, h: midH, label: '模块 2 · 主信息区' },
    { id: 'bottom', y: topH + midH, h: botH, label: '模块 3 · 出口设施' },
  ]

  return <svg
    ref={svgRef}
    xmlns="http://www.w3.org/2000/svg"
    viewBox={`0 0 ${width} ${height}`}
    width={width}
    height={height}
    role="img"
    aria-label={doc.name}
  >
    <title>{doc.name}</title>
    {/* Base frame */}
    <rect width={width} height={height} rx={12} fill={midBg} />
    {/* Module 1: Top arrow band */}
    <rect width={width} height={topH} fill={topBg} />
    {doc.spec === 'short-white' && <rect width={width} height={16} fill={doc.themeColor} />}
    <g transform={`translate(${arrowX} ${arrowY}) scale(${arrowSize / 100})`}>
      <path fill={topFg} transform={arrowGeo.rotate === undefined ? undefined : `rotate(${arrowGeo.rotate} 50 50)`} d={arrowGeo.d} />
    </g>

    {/* Module 2: Middle primary info */}
    <rect x={0} y={topH} width={width} height={midH} fill={midBg} />
    {!isShortColor && <line x1={24} x2={width - 24} y1={topH} y2={topH} stroke="rgba(0,0,0,0.1)" strokeWidth={2} />}
    {renderVerticalStack(doc.middleBlocks, 24, topH + 18, width - 48, midH - 36, midFg, midSub, 'rgba(0,0,0,0.18)', doc.system)}

    {/* Module 3: Bottom exit & facilities */}
    <rect x={0} y={topH + midH} width={width} height={botH} fill={botBg} />
    {renderHorizontalRow(doc.bottomBlocks, 22, topH + midH + 14, width - 44, botH - 28, botFg, botSub, 'rgba(255,255,255,0.22)', doc.system)}

    {/* Outer subtle border */}
    <rect x={1} y={1} width={width - 2} height={height - 2} rx={11} fill="none" stroke="rgba(0,0,0,0.16)" strokeWidth={2} />

    {/* Interactive module hit areas */}
    {onSelectModule && zones.map((z) => {
      const active = activeModule === z.id
      return <g key={z.id} style={{ cursor: 'pointer' }} onClick={(e) => { e.stopPropagation(); onSelectModule(z.id) }}>
        <rect x={3} y={z.y + 3} width={width - 6} height={z.h - 6} rx={6}
          fill="transparent"
          stroke={active ? '#3b82f6' : 'transparent'}
          strokeWidth={active ? 3 : 0}
          strokeDasharray={active ? '8 5' : undefined} />
      </g>
    })}
  </svg>
}
