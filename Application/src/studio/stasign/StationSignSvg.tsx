import type { Ref } from 'react'
import { fontFamily, mtrLatin } from '../../assets/fonts'
import { contrastOutline } from '../../renderer/SignSvgRenderer'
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

export function StationSignSvg({
  doc, svgRef,
}: {
  doc: StationSignDoc
  svgRef?: Ref<SVGSVGElement>
}) {
  const meta = stationTemplateMeta[doc.template]
  const { width: w, height: h } = meta
  const font = fontFamily('', meta.system === 'mtr' ? 'mtr' : meta.system === 'jr' ? 'jr' : 'shanghai-metro', 'modern', meta.system === 'beijing' ? 'beijing' : undefined)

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
    const cnSize = fitText(doc.stationCn, 440, 62)
    const enSize = fitText(doc.stationEn, 440, 24, false)
    const isLeft = doc.direction === 'left'
    const next = doc.nextBranches[0]
    return <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label={doc.name}>
      <title>{doc.name}</title>
      <rect width={w} height={h} rx={8} fill="#ffffff" />
      {/* 顶部线路色带 */}
      <rect width={w} height={18} fill={doc.primaryColor} />
      {doc.multiBranch && <rect y={18} width={w} height={10} fill={doc.secondaryColor} />}

      {/* 左侧上海方块线路标 */}
      <g transform="translate(38 54)" fontFamily={font} textAnchor="middle" fontWeight={800}>
        <rect width={84} height={84} rx={12} fill={doc.primaryColor} />
        <text x={42} y={48} fill={inkFor(doc.primaryColor)} fontSize={/^\d+$/.test(doc.primaryLineCode) ? 42 : 22}>{doc.primaryLineCode}</text>
        {/^\d+$/.test(doc.primaryLineCode) && <text x={42} y={72} fill={inkFor(doc.primaryColor)} fontSize={16} fontWeight={650}>号线</text>}
      </g>

      {/* 居中本站名 */}
      <g fontFamily={font} textAnchor="middle">
        <text x={w / 2} y={108} fill="#1c2026" fontSize={cnSize} fontWeight={800}>{doc.stationCn}</text>
        <text x={w / 2} y={146} fill="#4b5563" fontSize={enSize} fontWeight={600}>{doc.stationEn}</text>
      </g>

      {/* 换乘线路圆点 */}
      {doc.transferColors.length > 0 && <g transform={`translate(${w - 44 - doc.transferColors.length * 34} 78)`}>
        {doc.transferColors.map((c, i) => <circle key={i} cx={i * 34 + 14} cy={14} r={12} fill={c} />)}
      </g>}

      {/* 底部横贯色条 + 站点圆点 */}
      <rect x={38} y={200} width={w - 76} height={16} rx={8} fill={doc.primaryColor} />
      <circle cx={w / 2} cy={208} r={16} fill="#ffffff" stroke={doc.primaryColor} strokeWidth={7} />

      {/* 上一站 / 下一站 */}
      {!doc.isTerminus && <g fontFamily={font}>
        {doc.prevCn && <g transform="translate(46 258)">
          <text x={0} y={0} fill="#6b7280" fontSize={26} fontWeight={700}>{isLeft ? `${doc.prevCn}` : doc.prevCn}</text>
          <text x={0} y={26} fill="#9ca3af" fontSize={16}>{doc.prevEn}</text>
        </g>}
        <g transform={`translate(${w - 46} 258)`} textAnchor="end">
          <text x={0} y={0} fill="#141923" fontSize={28} fontWeight={800}>
            {isLeft ? `← ${next.stationCn}` : `${next.stationCn} →`}
          </text>
          <text x={0} y={26} fill="#4b5563" fontSize={16} fontWeight={600}>{next.stationEn}</text>
        </g>
      </g>}
      {doc.isTerminus && <text x={w / 2} y={272} fontFamily={font} fontSize={26} fontWeight={700} fill="#374151" textAnchor="middle">终点站 · Terminus</text>}
    </svg>
  }

  // ══════════════ 4. 港铁 MTR 马赛克站名牌 ══════════════
  if (doc.template === 'mtr-mosaic') {
    const ink = inkFor(doc.primaryColor)
    const cnSize = fitText(doc.stationCn, w - 160, 118)
    const enSize = fitText(doc.stationEn, w - 180, 44, false)
    const patternId = `mtr-tile-${doc.id.slice(0, 8)}`
    const next = doc.nextBranches[0]
    return <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label={doc.name}>
      <title>{doc.name}</title>
      <defs>
        <pattern id={patternId} width="24" height="24" patternUnits="userSpaceOnUse">
          <rect width="24" height="24" fill={doc.primaryColor} />
          <rect x="1" y="1" width="10" height="10" fill="rgba(255,255,255,0.06)" />
          <rect x="13" y="13" width="10" height="10" fill="rgba(0,0,0,0.08)" />
          <path d="M0 12 H24 M12 0 V24 M0 24 H24 M24 0 V24" stroke="rgba(0,0,0,0.16)" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width={w} height={h} fill={doc.mosaic ? `url(#${patternId})` : doc.primaryColor} />
      {/* 顶部和底部微光泽边条 */}
      <rect width={w} height={12} fill="rgba(0,0,0,0.18)" />
      <rect y={h - 68} width={w} height={68} fill="rgba(0,0,0,0.28)" />

      <g textAnchor="middle">
        <text x={w / 2} y={196} fill={ink} fontFamily={font} fontSize={cnSize} fontWeight={800} letterSpacing={18}>{doc.stationCn}</text>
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
  if (doc.template === 'jr-east') {
    const cnSize = fitText(doc.stationCn, 540, 84)
    const next = doc.nextBranches[0]
    const codeText = doc.stationCodePrefix || 'JY'
    const codeNum = doc.stationCodeNum || '01'
    return <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label={doc.name}>
      <title>{doc.name}</title>
      <rect width={w} height={h} rx={8} fill="#ffffff" />
      <rect x={2} y={2} width={w - 4} height={h - 4} rx={7} fill="none" stroke="#d0d7e2" strokeWidth={3} />

      {/* 粗框 JR 车站编号 */}
      <g transform="translate(88 78)" fontFamily={font} textAnchor="middle" fontWeight={800}>
        <rect x={5} y={5} width={96} height={110} rx={12} fill="#ffffff" stroke={doc.primaryColor} strokeWidth={10} />
        <text x={53} y={48} fill="#141923" fontSize={30}>{codeText}</text>
        <text x={53} y={96} fill="#141923" fontSize={42}>{codeNum}</text>
      </g>

      {/* 居中振假名 + 汉字 + 罗马音 + 中韩副标 */}
      <g fontFamily={font} textAnchor="middle">
        {doc.ruby && <text x={w / 2 + 24} y={66} fill="#374151" fontSize={22} fontWeight={700} letterSpacing={4}>{doc.ruby}</text>}
        <text x={w / 2 + 24} y={156} fill="#141923" fontSize={cnSize} fontWeight={800}>{doc.stationCn}</text>
        <text x={w / 2 + 24} y={204} fill="#141923" fontSize={30} fontWeight={700}>{doc.stationEn}</text>
        {doc.extraTranslation && <text x={w / 2 + 24} y={238} fill="#6b7280" fontSize={18} fontWeight={600}>{doc.extraTranslation}</text>}
      </g>

      {/* 横贯色带 + 绿底中央色块 + 箭头三角 */}
      <g transform="translate(0 282)">
        <rect x={0} y={0} width={w} height={54} fill="#008c3c" />
        {/* 左右方向三角 */}
        {(doc.direction === 'left' || doc.direction === 'both') && <polygon points="18,27 52,7 52,47" fill="#ffffff" />}
        {(doc.direction === 'right' || doc.direction === 'both') && !doc.isTerminus && <polygon points={`${w - 18},27 ${w - 52},7 ${w - 52},47`} fill="#ffffff" />}
        {/* 中央线路色方块 */}
        <rect x={w / 2 - 42} y={0} width={84} height={54} fill={doc.primaryColor} />
        {doc.multiBranch && <rect x={w / 2 - 42} y={27} width={84} height={27} fill={doc.secondaryColor} />}
      </g>

      {/* 上一站 / 下一站 */}
      <g fontFamily={font}>
        {doc.prevCn && <g transform="translate(64 388)">
          <text x={0} y={0} fill="#1f2937" fontSize={34} fontWeight={700}>{doc.prevCn}</text>
          <text x={0} y={30} fill="#6b7280" fontSize={19} fontWeight={500}>{doc.prevEn}</text>
        </g>}
        {!doc.isTerminus && next.stationCn && <g transform={`translate(${w - 64} 388)`} textAnchor="end">
          <text x={0} y={0} fill="#1f2937" fontSize={34} fontWeight={700}>{next.stationCn}</text>
          <text x={0} y={30} fill="#6b7280" fontSize={19} fontWeight={500}>{next.stationEn}</text>
        </g>}
      </g>
    </svg>
  }

  // ══════════════ 6. JR 柱式竖版站名牌 (たて型駅名標) ══════════════
  const chars = Array.from(doc.stationCn.replace(/\s+/g, ''))
  const charGap = Math.min(82, 340 / Math.max(1, chars.length))
  const startY = 230 + (340 - charGap * chars.length) / 2
  const next = doc.nextBranches[0]
  return <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label={doc.name}>
    <title>{doc.name}</title>
    <rect width={w} height={h} rx={10} fill="#ffffff" />
    <rect x={2} y={2} width={w - 4} height={h - 4} rx={9} fill="none" stroke="#cfd6e1" strokeWidth={3} />
    <rect width={w} height={28} fill="#008c3c" />
    <rect y={28} width={w} height={14} fill={doc.primaryColor} />

    {/* 顶部站号 */}
    <g transform={`translate(${w / 2 - 42} 66)`} fontFamily={font} textAnchor="middle" fontWeight={800}>
      <rect x={4} y={4} width={76} height={86} rx={10} fill="#ffffff" stroke={doc.primaryColor} strokeWidth={8} />
      <text x={42} y={38} fill="#141923" fontSize={24}>{doc.stationCodePrefix || 'JY'}</text>
      <text x={42} y={76} fill="#141923" fontSize={34}>{doc.stationCodeNum || '01'}</text>
    </g>

    {/* 竖排汉字 */}
    <g fontFamily={font} textAnchor="middle">
      {doc.ruby && <text x={w / 2} y={188} fill="#4b5563" fontSize={18} fontWeight={700}>{doc.ruby}</text>}
      {chars.map((ch, i) => (
        <text key={i} x={w / 2} y={startY + i * charGap + 48} fill="#141923" fontSize={Math.min(62, charGap * 0.8)} fontWeight={800}>{ch}</text>
      ))}
      <text x={w / 2} y={626} fill="#1f2937" fontSize={24} fontWeight={700}>{doc.stationEn}</text>
      {doc.extraTranslation && <text x={w / 2} y={656} fill="#6b7280" fontSize={14}>{doc.extraTranslation}</text>}
    </g>

    {/* 底部下一站色带 */}
    <rect x={0} y={h - 72} width={w} height={72} fill="#008c3c" />
    <text x={w / 2} y={h - 38} fontFamily={font} fontSize={20} fontWeight={700} fill="#ffffff" textAnchor="middle">
      {doc.isTerminus ? '終点 Terminus' : `次は ${next.stationCn}`}
    </text>
    {!doc.isTerminus && <text x={w / 2} y={h - 14} fontFamily={font} fontSize={14} fill="rgba(255,255,255,0.85)" textAnchor="middle">{next.stationEn}</text>}
  </svg>
}
