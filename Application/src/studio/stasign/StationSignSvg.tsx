import type { Ref } from 'react'
import { fontFamily, mtrLatin } from '../../assets/fonts'
import { contrastOutline } from '../../renderer/SignSvgRenderer'
import { resolveArrowGeometry } from '../../standards/arrows'
import { C } from '../../standards/helpers'
import { JrStationCode } from '../components/JrStationCode'
import { BlockSvg } from '../mainsign/MainSignSvg'
import { stationTemplateMeta, type StationSignDoc } from '../types/studio'

function splitEnTwoLines(en: string): [string, string] {
  const words = en.trim().split(/\s+/)
  if (words.length <= 1) return [en, '']
  const mid = Math.ceil(words.length / 2)
  return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')]
}

function fitText(text: string, maxW: number, baseSize: number, cjk = true) {
  if (!text) return baseSize
  const units = Array.from(text).reduce((s, ch) => s + ((ch.codePointAt(0) ?? 0) > 0x2ff ? (cjk ? 1.02 : 0.96) : 0.56), 0)
  return Math.min(baseSize, maxW / Math.max(0.5, units))
}

function inkFor(bg: string) {
  return contrastOutline(bg) === '#151515' ? '#171717' : '#ffffff'
}

function StationArrow({ standard, direction, x, y, size, color }: {
  standard: 'shanghai-metro' | 'mtr' | 'jr'; direction: 'left' | 'right' | 'left-right'; x: number; y: number; size: number; color: string
}) {
  const { d, rotate } = resolveArrowGeometry(standard, direction)
  return <g transform={`translate(${x} ${y}) scale(${size / 100})`}>
    <path d={d} fill={color} transform={rotate === undefined ? undefined : `rotate(${rotate} 50 50)`} />
  </g>
}

export function StationSignSvg({
  doc, svgRef,
}: {
  doc: StationSignDoc
  svgRef?: Ref<SVGSVGElement>
}) {
  const meta = stationTemplateMeta[doc.template]
  const { width: w, height: h } = meta
  const font = fontFamily('', meta.system === 'mtr' ? 'mtr' : meta.system === 'jr' ? 'jr' : 'shanghai-metro', 'modern', meta.system === 'beijing' ? 'beijing' : undefined)

  const transfers = (center: number, y: number, size: number) => {
    const gap = 7
    const step = size + gap
    const totalWidth = doc.transferColors.length * step - gap
    return doc.transferColors.map((color, i) => {
      const code = doc.transferCodes?.[i] ?? ''
      return <g key={i} transform={`translate(${center - totalWidth / 2 + i * step} ${y})`}>
        <rect width={size} height={size} rx={3} fill={color} />
        <text x={size / 2} y={size * 0.73} fontSize={fitText(code, size - 6, size * 0.57)} fontWeight={800} textAnchor="middle" fill={inkFor(color)}>{code}</text>
      </g>
    })
  }

  if (doc.template === 'sh-wall-name') {
    const dark = doc.wallTone !== 'white'
    const fg = dark ? '#ffffff' : '#1c2026'
    return <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label={doc.name}>
      <title>{doc.name}</title>
      <rect width={w} height={h} fill={dark ? C.shDark : C.white} />
      <rect width={w} height={18} fill={doc.primaryColor} />
      {doc.multiBranch && <rect y={18} width={w} height={8} fill={doc.secondaryColor} />}
      <g fontFamily={font} textAnchor="middle" fill={fg}>
        <rect x={38} y={58} width={96} height={83} rx={8} fill={doc.primaryColor} />
        <text x={86} y={109} fill={inkFor(doc.primaryColor)} fontSize={fitText(doc.primaryLineCode, 80, 44)} fontWeight={800}>{doc.primaryLineCode}</text>
        <text x={w / 2} y={132} fontSize={fitText(doc.stationCn, w - 300, 94)} fontWeight={800}>{doc.stationCn}</text>
        <text x={w / 2} y={187} fontSize={fitText(doc.stationEn, w - 160, 46, false)} fontWeight={600}>{doc.stationEn}</text>
        {transfers(w / 2, 218, 40)}
      </g>
      <rect y={h - 9} width={w} height={9} fill={doc.primaryColor} />
    </svg>
  }

  if (doc.template === 'sh-psd-strip') {
    const stations = [doc.routeStartCn ?? '', doc.prevCn, doc.stationCn, doc.isTerminus ? '' : doc.nextBranches[0].stationCn, doc.isTerminus ? '' : doc.routeEndCn ?? '']
    const isLeft = doc.direction === 'left'
    if (isLeft) stations.reverse()
    return <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label={doc.name}>
      <title>{doc.name}</title>
      <rect width={w} height={h} fill="#ffffff" />
      <rect width={w} height={12} fill={doc.primaryColor} />
      <g fontFamily={font}>
        <text x={38} y={58} fontSize={25} fontWeight={800} fill="#141923">{doc.primaryLineName}</text>
        <text x={w / 2} y={58} textAnchor="middle" fontSize={fitText(doc.stationEn, 480, 23, false)} fontWeight={600} fill="#4b5563">{doc.stationEn}</text>
        <rect x={105} y={139} width={w - 210} height={12} rx={6} fill={C.shSuburban} />
        {!doc.isTerminus && <rect x={isLeft ? 105 : w / 2} y={139} width={w / 2 - 105} height={12} fill={doc.primaryColor} />}
        {stations.map((name, i) => {
          const x = 150 + i * 200
          const active = i === 2
          const passed = isLeft ? i > 2 : i < 2
          const stopColor = passed || !name ? C.shSuburban : doc.primaryColor
          return <g key={i}>
            <circle cx={x} cy={145} r={active ? 15 : 10} fill={active ? stopColor : C.white} stroke={active ? C.shDark : stopColor} strokeWidth={4} />
            <text x={x} y={112} textAnchor="middle" fontSize={fitText(name, 182, active ? 34 : 25)}
              fontWeight={active ? 800 : 600} fill={passed ? C.shSuburban : C.shDark}>{name}</text>
          </g>
        })}
        {transfers(w / 2, 181, 30)}
      </g>
      {doc.direction !== 'right' && !doc.isTerminus && <StationArrow standard="shanghai-metro" direction="left" x={38} y={121} size={48} color="#141923" />}
      {doc.direction !== 'left' && !doc.isTerminus && <StationArrow standard="shanghai-metro" direction="right" x={w - 86} y={121} size={48} color="#141923" />}
    </svg>
  }

  if (doc.template === 'mtr-platform-strip' || doc.template === 'jr-hanging-band') {
    const mtr = doc.template === 'mtr-platform-strip'
    const number = doc.platformNumber ?? (mtr ? '1' : '4')
    const arrowDirection = doc.direction === 'both' ? 'left-right' : doc.direction
    const next = doc.nextBranches[0]
    const destination = doc.isTerminus ? '終點站' : `往 ${next.stationCn}`
    const destinationEn = doc.isTerminus ? 'Terminus' : `To ${next.stationEn}`
    return <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label={doc.name}>
      <title>{doc.name}</title>
      <rect width={w} height={h} fill={mtr ? '#00204a' : '#24272c'} />
      <rect y={h - 14} width={w} height={14} fill={doc.primaryColor} />
      <g fontFamily={font} fill="#ffffff">
        {mtr ? <>
          <circle cx={119} cy={114} r={78} fill={doc.primaryColor} stroke="#ffffff" strokeWidth={5} />
          <text x={119} y={118} textAnchor="middle" dominantBaseline="central" fontFamily={mtrLatin}
            fontSize={fitText(number, 128, 96)} fontWeight={800} fill={inkFor(doc.primaryColor)}>{number}</text>
          <text x={238} y={99} fontSize={fitText(destination, 520, 60)} fontWeight={800}>{destination}</text>
          <text x={238} y={145} fontSize={fitText(destinationEn, 520, 33, false)} fontFamily={mtrLatin}>{destinationEn}</text>
          <text x={238} y={198} fontSize={fitText(doc.primaryLineName, 520, 23)}>{doc.primaryLineName}</text>
        </> : <>
          <rect width={194} height={h - 14} fill={doc.primaryColor} />
          <g fill={inkFor(doc.primaryColor)} textAnchor="middle" fontWeight={800}>
            <text x={97} y={165} fontSize={fitText(number, 160, 120)}>{number}</text>
            <text x={97} y={216} fontSize={27}>番線</text>
          </g>
          <g textAnchor="middle">
            <text x={617} y={54} fontSize={fitText(doc.ruby, 640, 24)}>{doc.ruby}</text>
            <text x={617} y={126} fontSize={fitText(doc.stationCn, 640, 68)} fontWeight={800}>{doc.stationCn}</text>
            <text x={617} y={174} fontSize={fitText(doc.stationEn, 640, 32, false)}>{doc.stationEn}</text>
          </g>
          <path d={`M218 205H${w - 24}`} stroke={doc.primaryColor} strokeWidth={3} />
          <text x={280} y={247} fontSize={fitText(doc.prevCn, 260, 27)}>{doc.prevCn}</text>
          <text x={280} y={275} fontSize={fitText(doc.prevEn, 260, 19, false)}>{doc.prevEn}</text>
          {!doc.isTerminus && <g textAnchor="end">
            <text x={w - 90} y={247} fontSize={fitText(next.stationCn, 260, 27)}>{next.stationCn}</text>
            <text x={w - 90} y={275} fontSize={fitText(next.stationEn, 260, 19, false)}>{next.stationEn}</text>
          </g>}
        </>}
      </g>
      {mtr && !doc.isTerminus && <StationArrow standard="mtr" direction={arrowDirection} x={w - 166} y={58} size={112} color="#ffffff" />}
      {!mtr && doc.direction !== 'right' && <StationArrow standard="jr" direction="left" x={225} y={230} size={40} color="#ffffff" />}
      {!mtr && doc.direction !== 'left' && !doc.isTerminus && <StationArrow standard="jr" direction="right" x={w - 70} y={230} size={40} color="#ffffff" />}
    </svg>
  }

  // ══════════════ 1. 北京地铁站名站牌 (1:1 复刻 Central Go，支持多交路双色带 & 终点站) ══════════════
  if (doc.template === 'bj-standard') {
    const [en1, en2] = doc.twoLineEn ? splitEnTwoLines(doc.stationEn) : [doc.stationEn, '']
    const cnSize = fitText(doc.stationCn, w - 120, 86)
    const enSize = fitText(en1, w - 160, 34, false)
    const ribbonY = doc.twoLineEn && en2 ? 228 : 206
    const ribbonH = doc.multiBranch ? 24 : 20
    const isLeft = doc.direction === 'left'
    const branches = doc.multiBranch ? doc.nextBranches : [doc.nextBranches[0]]

    const renderLinePill = (code: string, cn: string, color: string, px: number, py: number) => {
      const label = /^\d+$/.test(code) ? `${code} 号线` : (cn || code)
      const pw = Math.max(88, label.length * 17 + 26)
      return <g transform={`translate(${px} ${py})`}>
        <rect width={pw} height={36} rx={7} fill={color} />
        <text x={pw / 2} y={24} fill={inkFor(color)} fontSize={18} fontWeight={700} textAnchor="middle">{label}</text>
      </g>
    }

    return <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label={doc.name}>
      <title>{doc.name}</title>
      <rect width={w} height={h} rx={8} fill="#ffffff" />
      <rect x={1} y={1} width={w - 2} height={h - 2} rx={7} fill="none" stroke="#d8dde6" strokeWidth={2} />

      <g fontFamily={font} textAnchor="middle">
        <text x={w / 2} y={118} fill="#141923" fontSize={cnSize} fontWeight={800} letterSpacing={doc.stationCn.length <= 4 ? 6 : 2}>{doc.stationCn}</text>
        <text x={w / 2} y={168} fill="#2b3445" fontSize={enSize} fontWeight={600}>{en1}</text>
        {doc.twoLineEn && en2 && <text x={w / 2} y={202} fill="#2b3445" fontSize={enSize * 0.92} fontWeight={600}>{en2}</text>}
      </g>

      {/* 单色或双色横贯线路色带 */}
      {doc.multiBranch ? <>
        <rect x={44} y={ribbonY} width={w - 88} height={ribbonH / 2} fill={doc.primaryColor} />
        <rect x={44} y={ribbonY + ribbonH / 2} width={w - 88} height={ribbonH / 2} fill={doc.secondaryColor} />
      </> : <rect x={44} y={ribbonY} width={w - 88} height={ribbonH} rx={3} fill={doc.primaryColor} />}

      {/* 下半区：终点站提示 或 下一站导向 */}
      {doc.isTerminus ? <g fontFamily={font} textAnchor="middle">
        <text x={w / 2} y={ribbonY + 112} fill="#374151" fontSize={36} fontWeight={700}>终点站 · 请全部下车</text>
        <text x={w / 2} y={ribbonY + 150} fill="#6b7280" fontSize={22} fontWeight={500}>Terminus · Please Alight Here</text>
      </g> : <g fontFamily={font}>
        {/* 下一站标题与主方向箭头 */}
        <g transform={`translate(${isLeft ? 64 : w - 390} ${ribbonY + 46})`}>
          {isLeft ? <>
            <path d="M26 2 L4 18 L26 34 V24 H52 V12 H26 Z" fill="#1f2937" />
            <text x={66} y={25} fill="#1f2937" fontSize={23} fontWeight={700}>下一站</text>
            <text x={144} y={24} fill="#5b6678" fontSize={18} fontWeight={500}>Next Station</text>
          </> : <>
            <text x={120} y={25} fill="#1f2937" fontSize={23} fontWeight={700} textAnchor="end">下一站</text>
            <text x={132} y={24} fill="#5b6678" fontSize={18} fontWeight={500}>Next Station</text>
            <path d="M276 2 L298 18 L276 34 V24 H250 V12 H276 Z" fill="#1f2937" />
          </>}
        </g>

        {/* 单交路或双交路分支行 */}
        {branches.map((br, idx) => {
          const rowY = ribbonY + 108 + idx * 70
          const pillW = Math.max(88, ((/^\d+$/.test(br.lineCode) ? `${br.lineCode} 号线` : br.lineCn || br.lineCode).length) * 17 + 26)
          if (isLeft) {
            return <g key={idx}>
              {renderLinePill(br.lineCode, br.lineCn, br.lineColor, 64, rowY - 22)}
              <text x={64 + pillW + 20} y={rowY + 4} fill="#141923" fontSize={32} fontWeight={800}>{br.stationCn}</text>
              <text x={64 + pillW + 20} y={rowY + 29} fill="#5b6678" fontSize={18} fontWeight={500}>{br.stationEn}</text>
            </g>
          }
          return <g key={idx}>
            {renderLinePill(br.lineCode, br.lineCn, br.lineColor, w - 64 - pillW, rowY - 22)}
            <text x={w - 64 - pillW - 20} y={rowY + 4} fill="#141923" fontSize={32} fontWeight={800} textAnchor="end">{br.stationCn}</text>
            <text x={w - 64 - pillW - 20} y={rowY + 29} fill="#5b6678" fontSize={18} fontWeight={500} textAnchor="end">{br.stationEn}</text>
          </g>
        })}

        {/* 左侧/右侧上一站弱化显示（当为双向或补充时） */}
        {doc.prevCn && doc.direction === 'both' && <g transform={`translate(64 ${ribbonY + 104})`}>
          <text x={0} y={0} fill="#6b7280" fontSize={26} fontWeight={700}>← {doc.prevCn}</text>
          <text x={24} y={24} fill="#9ca3af" fontSize={16}>{doc.prevEn}</text>
        </g>}
      </g>}
    </svg>
  }

  // ══════════════ 2. 北京地铁双面屋顶地徽 ══════════════
  if (doc.template === 'bj-roof') {
    const cnSize = fitText(doc.stationCn, w - 260, 62)
    const renderSide = (yOff: number, label: string, dirLeft: boolean) => (
      <g transform={`translate(36 ${yOff})`}>
        <rect width={w - 72} height={240} rx={16} fill="#092f52" />
        <rect x={0} y={0} width={w - 72} height={18} rx={4} fill={doc.primaryColor} />
        {doc.multiBranch && <rect x={0} y={18} width={w - 72} height={10} fill={doc.secondaryColor} />}
        <text x={28} y={54} fill="rgba(255,255,255,0.55)" fontSize={14} fontFamily={font}>{label}</text>
        <g fontFamily={font} textAnchor="middle">
          <text x={(w - 72) / 2} y={132} fill="#ffffff" fontSize={cnSize} fontWeight={800}>{doc.stationCn}</text>
          <text x={(w - 72) / 2} y={176} fill="#d6e4f2" fontSize={26} fontWeight={600}>{doc.stationEn}</text>
        </g>
        <rect x={dirLeft ? 28 : w - 72 - 148} y={194} width={120} height={30} rx={6} fill={doc.primaryColor} />
        <text x={dirLeft ? 88 : w - 72 - 88} y={214} fill={inkFor(doc.primaryColor)} fontSize={16} fontWeight={700} fontFamily={font} textAnchor="middle">
          {doc.primaryLineName}
        </text>
      </g>
    )
    return <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label={doc.name}>
      <title>{doc.name}</title>
      <rect width={w} height={h} fill="#14171d" />
      {renderSide(24, '正面 Front', true)}
      {renderSide(292, '背面 Back', false)}
    </svg>
  }

  // ══════════════ 3. 上海地铁屏蔽门站名牌 ══════════════
  if (doc.template === 'sh-platform') {
    const isLeft = doc.direction === 'left'
    const next = doc.nextBranches[0]
    const platform = doc.platformNumber || '1'
    const passedInk = C.shSuburban
    const stops = [
      { x: isLeft ? w - 68 : 68, label: '上一站', sub: 'Previous Station', name: doc.prevCn, en: doc.prevEn, color: passedInk },
      { x: isLeft ? 68 : w - 68, label: '下一站', sub: 'Next Station', name: next.stationCn, en: next.stationEn, color: C.shDark },
    ]
    const lineBadge = { id: 'platform-line', kind: { type: 'line-badge', system: 'shanghai', variant: 'sh-db-line',
      code: doc.primaryLineCode, cn: doc.primaryLineName, en: doc.primaryLineEn, color: doc.primaryColor } } as const
    return <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label={doc.name}>
      <title>{doc.name}</title>
      <rect width={w} height={h} fill={C.white} />
      <g fontFamily={font} fill={C.shDark}>
        <g textAnchor="middle">
          <text x={w / 2} y={47} fontSize={16}>本站</text>
          <text x={w / 2} y={112} fontSize={fitText(doc.stationCn, 370, 66)} fontWeight={700}>{doc.stationCn}</text>
          <text x={w / 2} y={150} fontFamily="Arial, sans-serif" fontSize={fitText(doc.stationEn, 365, 29, false)}>{doc.stationEn}</text>
        </g>
        {stops.map(({ x, label, sub, name, en, color }, i) => name && !(i === 1 && doc.isTerminus) &&
          <g key={label} textAnchor={x < w / 2 ? 'start' : 'end'} fill={color}>
            <text x={x} y={66} fontSize={17}>{label} <tspan fontFamily="Arial, sans-serif" fontSize={12}>{sub}</tspan></text>
            <text x={x} y={113} fontSize={fitText(name, 235, 36)}>{name}</text>
            <text x={x} y={146} fontFamily="Arial, sans-serif" fontSize={fitText(en, 235, 18, false)}>{en}</text>
          </g>)}
        <path d={`M${isLeft ? w - 64 : 64} 178H${w / 2}`} stroke={passedInk} strokeWidth={9} />
        {!doc.isTerminus && <path d={`M${w / 2} 178H${isLeft ? 64 : w - 64}`} stroke={doc.primaryColor} strokeWidth={9} />}
        {doc.isTerminus
          ? <text x={68} y={269} fontSize={26}>终点站 · Terminus</text>
          : <>
            <StationArrow standard="shanghai-metro" direction={isLeft ? 'left' : 'right'} x={isLeft ? 64 : 418} y={232} size={52} color={C.shDark} />
            <text x={isLeft ? 134 : 390} y={255} textAnchor={isLeft ? 'start' : 'end'} fontSize={fitText(`往${next.stationCn}`, 305, 28)}>往{next.stationCn}</text>
            <text x={isLeft ? 134 : 390} y={282} textAnchor={isLeft ? 'start' : 'end'} fontFamily="Arial, sans-serif" fontSize={fitText('To ' + next.stationEn, 300, 16, false)}>To {next.stationEn}</text>
          </>}
        <circle cx={535} cy={259} r={34} fill="none" stroke={C.shDark} strokeWidth={2} />
        <text x={535} y={259} dominantBaseline="central" textAnchor="middle" fontFamily="Arial, sans-serif" fontSize={fitText(platform, 55, 43, false)}>{platform}</text>
        <text x={581} y={273} fontSize={24}>站台</text>
        <g transform="translate(666 219)">
          <BlockSvg item={lineBadge} width={238} height={80} fg={C.shDark} subFg={C.shDark} dividerColor={C.shDark} system="shanghai" />
        </g>
        <path d={`M64 316H${w - 64}`} stroke={doc.primaryColor} strokeWidth={6} />
      </g>
    </svg>
  }

  // ══════════════ 4. 港铁 MTR 马赛克站名牌 ══════════════
  if (doc.template === 'mtr-mosaic') {
    const background = doc.stationColor ?? doc.primaryColor
    const ink = inkFor(background)
    const cnSpacing = doc.stationCn.length <= 4 ? 18 : 9
    const cnSize = fitText(doc.stationCn, w - 100 - cnSpacing * doc.stationCn.length, 118)
    const enSize = fitText(doc.stationEn, w - 180, 44, false)
    const patternId = `mtr-tile-${doc.id.slice(0, 8)}`
    const next = doc.nextBranches[0]
    return <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label={doc.name}>
      <title>{doc.name}</title>
      <defs>
        <pattern id={patternId} width="24" height="24" patternUnits="userSpaceOnUse">
          <rect width="24" height="24" fill={background} />
          <rect x="1" y="1" width="10" height="10" fill="rgba(255,255,255,0.06)" />
          <rect x="13" y="13" width="10" height="10" fill="rgba(0,0,0,0.08)" />
          <path d="M0 12 H24 M12 0 V24 M0 24 H24 M24 0 V24" stroke="rgba(0,0,0,0.16)" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width={w} height={h} fill={doc.mosaic ? `url(#${patternId})` : background} />
      {/* 顶部和底部微光泽边条 */}
      <rect width={w} height={12} fill="rgba(0,0,0,0.18)" />
      <rect y={h - 68} width={w} height={68} fill="rgba(0,0,0,0.28)" />

      <g textAnchor="middle">
        <text x={w / 2} y={196} fill={ink} fontFamily={font} fontSize={cnSize} fontWeight={800} letterSpacing={cnSpacing}>{doc.stationCn}</text>
        <text x={w / 2} y={272} fill={ink} fontFamily={mtrLatin} fontSize={enSize} fontWeight={600} letterSpacing={2}>{doc.stationEn}</text>
      </g>

      {/* 底部月台方向栏 */}
      <g transform={`translate(40 ${h - 24})`} fontFamily={font} fill="#ffffff">
        <text x={0} y={0} fontSize={22} fontWeight={700}>{doc.primaryLineName}  <tspan fontFamily={mtrLatin} fontSize={18} opacity={0.85}>{doc.primaryLineEn}</tspan></text>
        {!doc.isTerminus && <text x={w - 80} y={0} fontSize={22} fontWeight={700} textAnchor="end">
          {doc.direction === 'left' ? `← 往 ${next.stationCn}  To ${next.stationEn}` : `往 ${next.stationCn}  To ${next.stationEn} →`}
        </text>}
        {doc.isTerminus && <text x={w - 80} y={0} fontSize={22} fontWeight={700} textAnchor="end">終點站  Terminus</text>}
      </g>
    </svg>
  }

  // ══════════════ 5. JR 东日本站名标 (駅名標) ══════════════
  const [legacyZh, legacyKo] = (doc.extraTranslation ?? '').split('·').map((part) => part.trim())
  const zh = doc.stationZh ?? legacyZh
  const ko = doc.stationKo ?? legacyKo
  const prefix = doc.stationCodePrefix || 'JY'
  const number = doc.stationCodeNum || '01'

  if (doc.template === 'jr-east') {
    const next = doc.nextBranches[0]
    const hasNext = !doc.isTerminus && Boolean(next.stationCn)
    const leftArrow = doc.direction !== 'right'
    const rightArrow = doc.direction !== 'left' && hasNext
    return <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label={doc.name}>
      <title>{doc.name}</title>
      <rect width={w} height={h} fill="#303837" />
      <rect x={18} y={18} width={w - 36} height={h - 36} fill={C.white} />
      <JrStationCode x={164} y={74} size={97} prefix={prefix} number={number} color={doc.primaryColor} threeLetter={doc.threeLetterCode} />
      {(doc.secondaryCodePrefix || doc.secondaryCodeNum) && <JrStationCode x={58} y={84} size={79}
        prefix={doc.secondaryCodePrefix ?? ''} number={doc.secondaryCodeNum ?? ''} color={doc.secondaryColor} />}
      <g fontFamily={font} fill="#141923">
        <text x={w / 2} y={149} textAnchor="middle" fontSize={fitText(doc.stationCn, 345, 94)} fontWeight={800}>{doc.stationCn}</text>
        {doc.ruby && <text x={w / 2} y={203} textAnchor="middle" fontSize={fitText(doc.ruby, 320, 32)} fontWeight={700}>{doc.ruby}</text>}
        {zh && <text x={659} y={112} lang="zh-CN" fontSize={fitText(zh, 137, 23)}>{zh}</text>}
        {ko && <text x={659} y={145} lang="ko" fontSize={fitText(ko, 137, 23)}>{ko}</text>}
        {doc.cityZoneMarks?.slice(0, 4).map((mark, i) => <g key={i} transform={`translate(${w - 52 - (Math.min(doc.cityZoneMarks!.length, 4) - i) * 24} 57)`}>
          <rect width={20} height={20} fill={mark === '山' ? '#141923' : C.white} stroke="#141923" strokeWidth={2} />
          <text x={10} y={15} fill={mark === '山' ? C.white : '#141923'} fontSize={14} fontWeight={800} textAnchor="middle">{mark}</text>
        </g>)}
      </g>
      <path d={`M74 246H${w - 74}V312H74L${leftArrow ? 34 : 74} 279Z`} fill={C.greenJR} />
      {rightArrow && <path d={`M${w - 74} 246L${w - 34} 279L${w - 74} 312Z`} fill={C.greenJR} />}
      <rect x={w / 2 - 24} y={246} width={48} height={66} fill={doc.primaryColor} />
      {doc.multiBranch && <rect x={w / 2 - 24} y={279} width={48} height={33} fill={doc.secondaryColor} />}
      <g fontFamily={font} fontWeight={700}>
        <text x={88} y={291} fill={C.white} fontSize={fitText(doc.prevCn, 330, 36)}>{doc.prevCn}</text>
        {hasNext && <text x={w - 88} y={291} fill={C.white} textAnchor="end" fontSize={fitText(next.stationCn, 330, 36)}>{next.stationCn}</text>}
        <text x={w / 2} y={390} fill="#141923" textAnchor="middle" fontSize={fitText(doc.stationEn, 350, 38, false)}>{doc.stationEn}</text>
        {doc.prevCodeNum && doc.prevCn && <JrStationCode x={62} y={345} size={51} prefix={prefix} number={doc.prevCodeNum} color={doc.primaryColor} />}
        <text x={doc.prevCodeNum ? 123 : 88} y={379} fill="#141923" fontSize={fitText(doc.prevEn, 192, 24, false)}>{doc.prevEn}</text>
        {hasNext && next.stationCodeNum && <JrStationCode x={w - 113} y={345} size={51} prefix={next.lineCode || prefix} number={next.stationCodeNum} color={next.lineColor || doc.primaryColor} />}
        {hasNext && <text x={next.stationCodeNum ? w - 123 : w - 88} y={379} fill="#141923" textAnchor="end" fontSize={fitText(next.stationEn, 192, 24, false)}>{next.stationEn}</text>}
      </g>
    </svg>
  }

  const kana = Array.from((doc.ruby || doc.stationCn).replace(/\s+/g, ''))
  const step = Math.min(53, 334 / Math.max(1, kana.length))
  const y = 110 + (334 - step * kana.length) / 2
  return <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label={doc.name}>
    <title>{doc.name}</title>
    <rect width={w} height={h} fill={C.white} />
    <rect x={2} y={2} width={w - 4} height={h - 4} fill="none" stroke="#a0a0a0" strokeWidth={3} />
    <rect x={w / 2 - 31} y={18} width={62} height={76} fill={doc.primaryColor} />
    <g textAnchor="middle" fill="#141923" fontFamily={font} fontWeight={800}>
      <text x={w / 2} y={y} fontSize={step * 0.9} dominantBaseline="central" aria-label={doc.ruby || doc.stationCn}>
        {kana.map((char, i) => <tspan key={i} x={w / 2} y={y + (i + 0.5) * step}>{char}</tspan>)}
      </text>
      <JrStationCode x={w / 2 - 49} y={450} size={98} prefix={prefix} number={number} color={doc.primaryColor} threeLetter={doc.threeLetterCode} />
      <text x={w / 2} y={613} fontSize={fitText(doc.stationEn, w - 32, 32, false)}>{doc.stationEn}</text>
      {zh && <text x={w / 2} y={656} lang="zh-CN" fontWeight={500} fontSize={fitText(zh, w - 32, 27)}>{zh}</text>}
      {ko && <text x={w / 2} y={697} lang="ko" fontWeight={500} fontSize={fitText(ko, w - 32, 27)}>{ko}</text>}
    </g>
  </svg>
}
