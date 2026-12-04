import {
  ChevronLeft, ChevronRight, Database, Layers, Minus, Plus, RotateCcw, Sparkles, X,
} from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { StudioViewport } from '../components/StudioViewport'
import { findLine, linesBySystem, stationDatabase, type StationPresetRecord } from '../data/stationDatabase'
import {
  createStationSign, stationTemplateMeta, transitSystemNames,
  type StationSignDoc, type StationTemplateId, type TransitSystem,
} from '../types/studio'
import { StationSignSvg } from './StationSignSvg'

const quickStationIds = ['sh-rmgc', 'sh-lyl', 'mtr-cen', 'mtr-adm', 'jr-tyo', 'jr-yhm', 'bj-ggz', 'bj-fb']
const mosaicStations = stationDatabase.filter((station) => station.system === 'mtr')

function templateForSystem(sys: TransitSystem): StationTemplateId {
  return sys === 'shanghai' ? 'sh-platform' : sys === 'mtr' ? 'mtr-mosaic' : sys === 'jr' ? 'jr-east' : 'bj-standard'
}

export function buildStationDocFromRecord(st: StationPresetRecord, id?: string, template?: StationTemplateId): StationSignDoc {
  const tpl = template && stationTemplateMeta[template].system === st.system ? template : templateForSystem(st.system)
  const primary = findLine(st.system, st.primaryLineCode)
  const secondary = st.secondaryLineCode ? findLine(st.system, st.secondaryLineCode) : linesBySystem(st.system)[1] ?? primary
  return {
    version: 3,
    designer: 'stasign',
    id: id ?? crypto.randomUUID(),
    name: `${st.stationCn} · 站名牌`,
    template: tpl,
    stationCn: st.stationCn,
    stationEn: st.stationEn,
    twoLineEn: false,
    ruby: st.ruby ?? '',
    stationCodePrefix: st.stationCodePrefix ?? primary.code,
    stationCodeNum: st.stationCodeNum ?? '01',
    ...(st.threeLetterCode && { threeLetterCode: st.threeLetterCode }),
    ...(st.stationZh && { stationZh: st.stationZh }),
    ...(st.stationKo && { stationKo: st.stationKo }),
    ...(st.prevCodeNum && { prevCodeNum: st.prevCodeNum }),
    ...(st.stationColor && { stationColor: st.stationColor }),
    ...(st.cityZoneMarks && { cityZoneMarks: [...st.cityZoneMarks] }),
    ...(st.secondaryCodePrefix && { secondaryCodePrefix: st.secondaryCodePrefix }),
    ...(st.secondaryCodeNum && { secondaryCodeNum: st.secondaryCodeNum }),
    ...(st.routeStartCn && { routeStartCn: st.routeStartCn }),
    ...(st.routeEndCn && { routeEndCn: st.routeEndCn }),
    extraTranslation: st.extraTranslation ?? '',
    primaryLineName: primary.cn,
    primaryLineEn: primary.en,
    primaryLineCode: primary.code,
    primaryColor: primary.color,
    multiBranch: Boolean(st.multiBranch),
    secondaryLineName: secondary.cn,
    secondaryLineEn: secondary.en,
    secondaryLineCode: secondary.code,
    secondaryColor: secondary.color,
    isTerminus: Boolean(st.isTerminus),
    ...(tpl === 'sh-platform' && { platformNumber: '1' }),
    mosaic: st.system === 'mtr',
    direction: st.system === 'jr' ? 'both' : 'right',
    prevCn: st.prevCn,
    prevEn: st.prevEn,
    nextBranches: [
      {
        stationCn: st.nextCn,
        stationEn: st.nextEn,
        ...(st.nextCodeNum && { stationCodeNum: st.nextCodeNum }),
        lineCode: primary.code,
        lineCn: primary.cn,
        lineEn: primary.en,
        lineColor: primary.color,
      },
      {
        stationCn: st.next2Cn || st.nextCn,
        stationEn: st.next2En || st.nextEn,
        lineCode: secondary.code,
        lineCn: secondary.cn,
        lineEn: secondary.en,
        lineColor: secondary.color,
      },
    ],
    transferColors: st.transfers.map((c) => findLine(st.system, c).color),
    transferCodes: [...st.transfers],
  }
}

export function StationSignEditor({
  doc, onChange, onReplace, onConvertToFreeboard, notify,
}: {
  doc: StationSignDoc
  onChange: (mutate: (draft: StationSignDoc) => void) => void
  onReplace: (next: StationSignDoc) => void
  onConvertToFreeboard?: (svgEl: SVGSVGElement | null) => void
  notify: (msg: string) => void
}) {
  const svgRef = useRef<SVGSVGElement>(null)
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [expandAll, setExpandAll] = useState(false)
  const [zoom, setZoom] = useState(82)
  const [showDb, setShowDb] = useState(false)
  const [dbFilter, setDbFilter] = useState<TransitSystem | 'all'>('all')
  const [dbQuery, setDbQuery] = useState('')

  const meta = stationTemplateMeta[doc.template]
  const sysLines = linesBySystem(meta.system)
  const isJR = doc.template === 'jr-east' || doc.template === 'jr-pillar'
  const showsPlatform = doc.template === 'jr-hanging-band' || doc.template === 'mtr-platform-strip' || doc.template === 'sh-platform'
  const showsTransferSquares = doc.template === 'sh-wall-name' || doc.template === 'sh-psd-strip'

  const filteredDb = useMemo(() => {
    const q = dbQuery.trim().toLowerCase()
    return stationDatabase.filter((s) => {
      if (dbFilter !== 'all' && s.system !== dbFilter) return false
      if (!q) return true
      return s.stationCn.toLowerCase().includes(q) || s.stationEn.toLowerCase().includes(q) || s.tag.toLowerCase().includes(q)
    })
  }, [dbFilter, dbQuery])

  function applyStation(st: StationPresetRecord) {
    onReplace(buildStationDocFromRecord(st, doc.id, doc.template))
    setShowDb(false)
    notify(`已导入「${st.stationCn}」车站数据`)
  }

  function switchTemplate(tpl: StationTemplateId) {
    const targetSys = stationTemplateMeta[tpl].system
    if (targetSys !== meta.system) {
      const fresh = createStationSign(doc.name, tpl)
      fresh.id = doc.id
      onReplace(fresh)
    } else {
      onChange((d) => { d.template = tpl })
    }
  }

  const showStep1 = expandAll || step === 1
  const showStep2 = expandAll || step === 2
  const showStep3 = expandAll || step === 3

  return <div className="studio-designer">
    {/* 顶部工具条 */}
    <div className="studio-subbar">
      <div className="studio-subbar-group">
        <span className="studio-subbar-label">当前模板</span>
        <strong style={{ fontSize: 13 }}>{meta.name}</strong>
        <span className="studio-badge-tag">{transitSystemNames[meta.system]}</span>
      </div>
      <div className="studio-subbar-group push">
        <button className="studio-mini-btn" onClick={() => setShowDb(true)}><Database size={13} /> 车站数据库</button>
        {onConvertToFreeboard && <button className="studio-mini-btn accent" onClick={() => onConvertToFreeboard(svgRef.current)}>
          <Sparkles size={13} /> 转入自由画布
        </button>}
      </div>
    </div>

    <div className="studio-body">
      {/* 左侧 3 步向导面板 (1:1 复刻 Central Go stasign.html) */}
      <aside className="studio-side left wizard">
        {/* 顶部 3 步导航胶囊 + 展开全部切换 */}
        <div className="wizard-header">
          <div className="wizard-steps">
            {([
              [1, '1 起步'],
              [2, '2 本站'],
              [3, '3 导向'],
            ] as [1 | 2 | 3, string][]).map(([num, label]) => (
              <button key={num} className={'wizard-step-pill ' + (!expandAll && step === num ? 'active' : '')}
                onClick={() => { setExpandAll(false); setStep(num) }}>
                {label}
              </button>
            ))}
          </div>
          <button className="studio-chip" style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}
            onClick={() => setExpandAll((v) => !v)}>
            <Layers size={12} /> {expandAll ? '返回分步向导' : '展开全部 3 步'}
          </button>
        </div>

        <div className="wizard-scroll">
          {/* ── Step 1: 起步与模板 ── */}
          {showStep1 && <section className="wizard-card">
            <h3 className="wizard-card-title">1. 起步与模板选择</h3>
            <button className="studio-primary-btn" style={{ width: '100%' }} onClick={() => setShowDb(true)}>
              <Database size={14} /> 从数据库导入车站
            </button>

            <div className="studio-sub-label">一键示例车站</div>
            <div className="studio-chip-row">
              {quickStationIds.map((id) => {
                const st = stationDatabase.find((s) => s.id === id)
                if (!st) return null
                return <button key={id} className="studio-chip" onClick={() => applyStation(st)}>
                  {st.stationCn}{st.multiBranch ? '·多交路' : st.isTerminus ? '·终点' : ''}
                </button>
              })}
            </div>

            <div className="studio-sub-label">站牌模板 · {Object.keys(stationTemplateMeta).length} 套</div>
            <div className="wizard-template-grid">
              {(Object.keys(stationTemplateMeta) as StationTemplateId[]).map((tpl) => {
                const info = stationTemplateMeta[tpl]
                return <button key={tpl} className={'wizard-tpl-btn ' + (doc.template === tpl ? 'active' : '')}
                  onClick={() => switchTemplate(tpl)}>
                  <strong>{info.name}</strong>
                  <span>{transitSystemNames[info.system]} · {info.width}×{info.height}</span>
                </button>
              })}
            </div>
          </section>}

          {/* ── Step 2: 本站站名与线路 ── */}
          {showStep2 && <section className="wizard-card">
            <h3 className="wizard-card-title">2. 本站站名与线路</h3>
            <div className="studio-form-grid single">
              <label className="studio-field"><span>本站中文 / 汉字站名</span>
                <input value={doc.stationCn} onChange={(e) => onChange((d) => { d.stationCn = e.target.value; d.name = `${e.target.value} · 站名牌` })} />
              </label>
              <label className="studio-field"><span>英文 / 拼音 / 罗马音</span>
                <input value={doc.stationEn} onChange={(e) => onChange((d) => { d.stationEn = e.target.value })} />
              </label>

              {doc.template === 'bj-standard' && <label className="wizard-check">
                <input type="checkbox" checked={doc.twoLineEn} onChange={(e) => onChange((d) => { d.twoLineEn = e.target.checked })} />
                <span>英文站名自动换行显示</span>
              </label>}

              {doc.template === 'mtr-mosaic' && <>
                <label className="wizard-check">
                  <input type="checkbox" checked={doc.mosaic} onChange={(e) => onChange((d) => { d.mosaic = e.target.checked })} />
                  <span>启用港铁纸皮石马赛克底纹</span>
                </label>
                <label className="studio-field"><span>车站马赛克色</span>
                  <select value={mosaicStations.find((st) => st.stationColor === doc.stationColor)?.id ?? (doc.stationColor ? 'custom' : '')} onChange={(e) => {
                    const color = mosaicStations.find((st) => st.id === e.target.value)?.stationColor
                    onChange((d) => { if (color) d.stationColor = color; else delete d.stationColor })
                  }}>
                    <option value="">跟随线路色</option>
                    <option value="custom" disabled>自定义色</option>
                    {mosaicStations.map((st) => <option key={st.id} value={st.id}>{st.stationCn} · {st.stationEn}</option>)}
                  </select>
                </label>
                <label className="studio-field"><span>自定义马赛克色</span>
                  <input type="color" value={doc.stationColor ?? doc.primaryColor} onChange={(e) => onChange((d) => { d.stationColor = e.target.value })} />
                </label>
              </>}

              {doc.template === 'sh-wall-name' && <label className="studio-field"><span>墙牌底色</span>
                <select value={doc.wallTone ?? 'dark'} onChange={(e) => onChange((d) => { d.wallTone = e.target.value === 'white' ? 'white' : 'dark' })}>
                  <option value="dark">深灰</option><option value="white">白色</option>
                </select>
              </label>}

              {showsPlatform && <label className="studio-field"><span>{meta.system === 'mtr' ? '月台编号' : meta.system === 'shanghai' ? '站台编号' : '番线编号'}</span>
                <input value={doc.platformNumber ?? (meta.system === 'jr' ? '4' : '1')} onChange={(e) => onChange((d) => { d.platformNumber = e.target.value })} />
              </label>}

              {doc.template === 'jr-hanging-band' && <label className="studio-field"><span>振假名 (平假名)</span>
                <input value={doc.ruby} onChange={(e) => onChange((d) => { d.ruby = e.target.value })} />
              </label>}

              {isJR && <>
                <label className="studio-field"><span>振假名 (平假名)</span>
                  <input value={doc.ruby} onChange={(e) => onChange((d) => { d.ruby = e.target.value })} />
                </label>
                <div className="studio-form-grid">
                  <label className="studio-field"><span>线路代号</span>
                    <input value={doc.stationCodePrefix} onChange={(e) => onChange((d) => { d.stationCodePrefix = e.target.value })} />
                  </label>
                  <label className="studio-field"><span>车站序号</span>
                    <input value={doc.stationCodeNum} onChange={(e) => onChange((d) => { d.stationCodeNum = e.target.value })} />
                  </label>
                </div>
                <label className="studio-field"><span>三字母站码</span>
                  <input maxLength={3} value={doc.threeLetterCode ?? ''} onChange={(e) => onChange((d) => { d.threeLetterCode = e.target.value.toUpperCase().replace(/[^A-Z]/g, '') })} />
                </label>
                <label className="studio-field"><span>简体中文</span>
                  <input value={doc.stationZh ?? doc.extraTranslation?.split('·')[0]?.trim() ?? ''} onChange={(e) => onChange((d) => { d.stationZh = e.target.value })} />
                </label>
                <label className="studio-field"><span>韩文</span>
                  <input value={doc.stationKo ?? doc.extraTranslation?.split('·')[1]?.trim() ?? ''} onChange={(e) => onChange((d) => { d.stationKo = e.target.value })} />
                </label>
                {doc.template === 'jr-east' && <div className="studio-form-grid">
                  <label className="studio-field"><span>上一站序号</span>
                    <input value={doc.prevCodeNum ?? ''} onChange={(e) => onChange((d) => { d.prevCodeNum = e.target.value })} />
                  </label>
                  <label className="studio-field"><span>下一站序号</span>
                    <input value={doc.nextBranches[0].stationCodeNum ?? ''} onChange={(e) => onChange((d) => { d.nextBranches[0].stationCodeNum = e.target.value })} />
                  </label>
                </div>}
                {doc.template === 'jr-east' && <>
                  <label className="studio-field"><span>特定都区市内标记（空格分隔）</span>
                    <input value={doc.cityZoneMarks?.join(' ') ?? ''} onChange={(e) => onChange((d) => {
                      d.cityZoneMarks = Array.from(e.target.value.replace(/[\s,，\[\]]/g, '')).slice(0, 4)
                    })} />
                  </label>
                  <div className="studio-form-grid">
                    <label className="studio-field"><span>第二站号代号</span>
                      <input value={doc.secondaryCodePrefix ?? ''} onChange={(e) => onChange((d) => { d.secondaryCodePrefix = e.target.value })} />
                    </label>
                    <label className="studio-field"><span>第二站号序号</span>
                      <input value={doc.secondaryCodeNum ?? ''} onChange={(e) => onChange((d) => { d.secondaryCodeNum = e.target.value })} />
                    </label>
                  </div>
                  <label className="studio-field"><span>第二站号色</span>
                    <input type="color" value={doc.secondaryColor} onChange={(e) => onChange((d) => { d.secondaryColor = e.target.value; d.nextBranches[1].lineColor = e.target.value })} />
                  </label>
                </>}
              </>}

              <div className="studio-sub-label">主线路与色带</div>
              <div className="studio-line-grid">
                {sysLines.map((ln) => (
                  <button key={ln.code} className={'studio-line-pill ' + (doc.primaryLineCode === ln.code ? 'active' : '')}
                    style={{ borderColor: ln.color + '88' }}
                    onClick={() => onChange((d) => {
                      d.primaryLineCode = ln.code
                      d.primaryLineName = ln.cn
                      d.primaryLineEn = ln.en
                      d.primaryColor = ln.color
                      d.nextBranches[0].lineCode = ln.code
                      d.nextBranches[0].lineCn = ln.cn
                      d.nextBranches[0].lineEn = ln.en
                      d.nextBranches[0].lineColor = ln.color
                    })}>
                    <span className="studio-line-dot" style={{ background: ln.color }} />
                    <span className="studio-line-name">{ln.cn}</span>
                  </button>
                ))}
              </div>
              <div className="studio-color-input">
                <input type="color" value={doc.primaryColor} onChange={(e) => onChange((d) => { d.primaryColor = e.target.value; d.nextBranches[0].lineColor = e.target.value })} />
                <input value={doc.primaryLineName} placeholder="主线路名" onChange={(e) => onChange((d) => { d.primaryLineName = e.target.value })} />
              </div>

              {showsTransferSquares && <>
                <div className="studio-sub-label">换乘线路</div>
                <div className="studio-chip-row">
                  {sysLines.map((line) => {
                    const active = doc.transferCodes?.includes(line.code)
                    return <button key={line.code} className={'studio-chip ' + (active ? 'active' : '')} aria-pressed={Boolean(active)}
                      onClick={() => onChange((d) => {
                        const codes = d.transferCodes ?? d.transferColors.map((color) => sysLines.find((ln) => ln.color === color)?.code ?? '')
                        const i = codes.indexOf(line.code)
                        d.transferCodes = codes
                        if (i < 0) {
                          codes.push(line.code)
                          d.transferColors.push(line.color)
                        } else {
                          codes.splice(i, 1)
                          d.transferColors.splice(i, 1)
                        }
                      })}>
                      <span className="studio-line-dot" style={{ background: line.color }} />{line.code}
                    </button>
                  })}
                </div>
              </>}

              <label className="wizard-check">
                <input type="checkbox" checked={doc.multiBranch} onChange={(e) => onChange((d) => { d.multiBranch = e.target.checked })} />
                <span>多交路 / 共线双色带站台</span>
              </label>

              {doc.multiBranch && <div className="studio-split-editor-box">
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>第二条共线 / 跨线线路</span>
                <div className="studio-color-input" style={{ marginTop: 4 }}>
                  <input type="color" value={doc.secondaryColor} onChange={(e) => onChange((d) => { d.secondaryColor = e.target.value; d.nextBranches[1].lineColor = e.target.value })} />
                  <input value={doc.secondaryLineName} placeholder="第二线路名" onChange={(e) => onChange((d) => { d.secondaryLineName = e.target.value; d.nextBranches[1].lineCn = e.target.value })} />
                </div>
              </div>}

              <label className="wizard-check">
                <input type="checkbox" checked={doc.isTerminus} onChange={(e) => onChange((d) => { d.isTerminus = e.target.checked })} />
                <span>本站是终点站 (隐藏下一站)</span>
              </label>
            </div>
          </section>}

          {/* ── Step 3: 邻站与导向设置 ── */}
          {showStep3 && <section className="wizard-card">
            <h3 className="wizard-card-title">3. 邻站与导向设置</h3>
            <div className="studio-form-grid single">
              <div className="studio-field"><span>行车导向方向</span>
                <div className="studio-seg">
                  {([['left', '← 向左'], ['right', '向右 →'], ['both', '↔ 双向']] as const).map(([val, lbl]) => (
                    <button key={val} className={doc.direction === val ? 'active' : ''}
                      onClick={() => onChange((d) => { d.direction = val })}>{lbl}</button>
                  ))}
                </div>
              </div>

              {doc.template === 'sh-psd-strip' && <div className="studio-form-grid">
                <label className="studio-field"><span>上上站</span>
                  <input value={doc.routeStartCn ?? ''} onChange={(e) => onChange((d) => { d.routeStartCn = e.target.value })} />
                </label>
                <label className="studio-field"><span>下下站</span>
                  <input value={doc.routeEndCn ?? ''} onChange={(e) => onChange((d) => { d.routeEndCn = e.target.value })} />
                </label>
              </div>}

              <label className="studio-field"><span>上一站中文</span>
                <input value={doc.prevCn} onChange={(e) => onChange((d) => { d.prevCn = e.target.value })} />
              </label>
              <label className="studio-field"><span>上一站英文</span>
                <input value={doc.prevEn} onChange={(e) => onChange((d) => { d.prevEn = e.target.value })} />
              </label>

              {!doc.isTerminus && <>
                <div className="studio-split-editor-box">
                  <strong>{doc.multiBranch ? '交路 1 · 下一站' : '下一站'}</strong>
                  <input value={doc.nextBranches[0].stationCn} placeholder="下一站中文"
                    onChange={(e) => onChange((d) => { d.nextBranches[0].stationCn = e.target.value })} />
                  <input value={doc.nextBranches[0].stationEn} placeholder="下一站英文"
                    onChange={(e) => onChange((d) => { d.nextBranches[0].stationEn = e.target.value })} />
                  <div className="studio-color-input">
                    <input type="color" value={doc.nextBranches[0].lineColor}
                      onChange={(e) => onChange((d) => { d.nextBranches[0].lineColor = e.target.value })} />
                    <input value={doc.nextBranches[0].lineCn} placeholder="线路徽章文字"
                      onChange={(e) => onChange((d) => { d.nextBranches[0].lineCn = e.target.value; d.nextBranches[0].lineCode = e.target.value })} />
                  </div>
                </div>

                {doc.multiBranch && <div className="studio-split-editor-box">
                  <strong>交路 2 · 下一站</strong>
                  <input value={doc.nextBranches[1].stationCn} placeholder="分支下一站中文"
                    onChange={(e) => onChange((d) => { d.nextBranches[1].stationCn = e.target.value })} />
                  <input value={doc.nextBranches[1].stationEn} placeholder="分支下一站英文"
                    onChange={(e) => onChange((d) => { d.nextBranches[1].stationEn = e.target.value })} />
                  <div className="studio-color-input">
                    <input type="color" value={doc.nextBranches[1].lineColor}
                      onChange={(e) => onChange((d) => { d.nextBranches[1].lineColor = e.target.value })} />
                    <input value={doc.nextBranches[1].lineCn} placeholder="分支线路徽章文字"
                      onChange={(e) => onChange((d) => { d.nextBranches[1].lineCn = e.target.value; d.nextBranches[1].lineCode = e.target.value })} />
                  </div>
                </div>}
              </>}
            </div>
          </section>}

          {!expandAll && <div className="wizard-nav-footer">
            <button className="studio-chip" disabled={step === 1} onClick={() => setStep((s) => Math.max(1, s - 1) as 1 | 2 | 3)}>
              <ChevronLeft size={13} /> 上一步
            </button>
            <button className="studio-primary-btn" disabled={step === 3} onClick={() => setStep((s) => Math.min(3, s + 1) as 1 | 2 | 3)}>
              下一步 <ChevronRight size={13} />
            </button>
          </div>}
        </div>
      </aside>

      {/* 中央网格预览画布 (支持拖拽平移、滚轮缩放、自适应视口) */}
      <StudioViewport
        boardWidth={meta.width}
        boardHeight={meta.height}
        zoom={zoom}
        onZoomChange={setZoom}
        topOverlay={<div className="studio-canvas-float-top">
          <button className="studio-float-btn danger" onClick={() => {
            const fresh = createStationSign(doc.name, doc.template)
            fresh.id = doc.id
            onReplace(fresh)
            notify('已重置当前模板默认值')
          }}>
            <RotateCcw size={13} /> 清空重置
          </button>
        </div>}
      >
        <StationSignSvg doc={doc} svgRef={svgRef} />
      </StudioViewport>
    </div>

    {/* 底部缩放控制栏 */}
    <div className="studio-bottom-bar">
      <span className="mono">{meta.width} × {meta.height} px · {meta.name}</span>
      <span className="muted">{doc.multiBranch ? '双交路双色带模式' : doc.isTerminus ? '终点站模式' : '标准站模式'}</span>
      <div className="studio-zoom-wrap push">
        <button aria-label="缩小" onClick={() => setZoom((z) => Math.max(30, z - 10))}><Minus size={13} /></button>
        <input type="range" min={30} max={160} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} aria-label="缩放比例" />
        <button aria-label="放大" onClick={() => setZoom((z) => Math.min(160, z + 10))}><Plus size={13} /></button>
        <span className="mono" style={{ minWidth: 38, textAlign: 'right' }}>{zoom}%</span>
        <button title="重置缩放" onClick={() => setZoom(82)}><RotateCcw size={12} /></button>
      </div>
    </div>

    {/* 车站数据库导入弹窗 */}
    {showDb && <div className="studio-modal-backdrop" onClick={() => setShowDb(false)}>
      <div className="studio-modal" onClick={(e) => e.stopPropagation()}>
        <header className="dialog-header">
          <h2><Database size={16} style={{ marginRight: 6, verticalAlign: -3 }} />从内置车站数据库导入</h2>
          <button onClick={() => setShowDb(false)}><X size={16} /></button>
        </header>
        <div className="studio-modal-body">
          <div className="studio-row-between" style={{ gap: 8, marginBottom: 10 }}>
            <div className="studio-seg">
              {(['all', 'shanghai', 'mtr', 'jr', 'beijing'] as const).map((s) => (
                <button key={s} className={dbFilter === s ? 'active' : ''} onClick={() => setDbFilter(s)}>
                  {s === 'all' ? '全部' : transitSystemNames[s]}
                </button>
              ))}
            </div>
            <input className="studio-input-sm" value={dbQuery} onChange={(e) => setDbQuery(e.target.value)} placeholder="搜索车站名…" />
          </div>
          <div className="studio-station-grid">
            {filteredDb.map((st) => (
              <button key={st.id} className="studio-station-card" onClick={() => applyStation(st)}>
                <div className="studio-station-title">
                  <strong>{st.stationCn}</strong>
                  <span className="studio-badge-tag">{transitSystemNames[st.system]}</span>
                </div>
                <span className="muted" style={{ fontSize: 11 }}>{st.stationEn} · {st.tag}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>}
  </div>
}
