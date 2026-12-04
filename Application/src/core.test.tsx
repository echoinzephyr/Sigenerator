import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { fontFamily } from './assets/fonts'
import { pictograms } from './assets/pictograms'
import { SignSvgRenderer } from './renderer/SignSvgRenderer'
import { serializeSvg, sizeForExport, toSvg } from './renderer/exportEngine'
import { resolveArrowGeometry } from './standards/arrows'
import { patterns, resolvePattern } from './standards/minecraft/patterns'
import { detachTemplate, instantiateTemplate, setTemplateParameter, templates } from './standards/registry'
import {
  accentPresets, computeAccentTokens, defaultSettings, normalizeHex,
  parseSettingsJson, resolveUiFontStack, surfaceThemes, useSettings,
} from './store/settingsStore'
import { activeTab, useWorkspace } from './store/workspaceStore'
import { createDocument, documentSchema, nodeBase, resizeBlockEdge, type SceneNode } from './types/document'
import { parseMcText } from './utils/mcTextParser'
import { deserializeSign, deserializeStudioDoc, serializeSign, serializeStudioDoc } from './utils/signFileFormat'
import { findSnap, resizeBox } from './utils/snapEngine'
import { stationDatabase } from './studio/data/stationDatabase'
import { MainSignSvg } from './studio/mainsign/MainSignSvg'
import {
  computeFaceLayout, insertBlockAtFlatIndex, moveBlockInFace, moveBlockToFlatIndex,
  setGroupAlignInFace, toggleDividerBetween,
} from './studio/mainsign/layoutEngine'
import { buildMainSignFromStation, instantiateMainSignPreset, mainSignPresets } from './studio/mainsign/presets'
import { buildStationDocFromRecord } from './studio/stasign/StationSignEditor'
import { StationSignSvg } from './studio/stasign/StationSignSvg'
import {
  block, createMainSign, createStationSign, createWallSign, group, stationTemplateMeta,
  type StationTemplateId, type TransitSystem, type WallSpec,
} from './studio/types/studio'
import { WallSignSvg } from './studio/wall/WallSignSvg'

describe('导视模板与 SVG', () => {
  it('为五大体系构建可保存和渲染的模板', () => {
    expect(templates.length).toBeGreaterThanOrEqual(18)
    expect(new Set(templates.map(({ standard }) => standard)).size).toBe(5)
    for (const template of templates) {
      const doc = instantiateTemplate(template)
      expect(documentSchema.safeParse(doc).success, template.id).toBe(true)
      expect(doc.nodes.length, template.id).toBeGreaterThan(0)
      const markup = renderToStaticMarkup(<SignSvgRenderer doc={doc} />)
      expect(markup).toContain('viewBox="0 0 ' + doc.width + ' ' + doc.height + '"')
      expect(markup).not.toMatch(/(?:NaN|Infinity)/)
    }
  })

  it('重排绑定模板时保留自由层，拆解时仅解锁模板层', () => {
    const doc = instantiateTemplate(templates[0])
    const custom: SceneNode = { ...nodeBase('overlay', { x: 10, y: 10, width: 60, height: 30 }, 'overlay'),
      type: 'shape', kind: 'rect', color: '#ff0000', locked: true }
    doc.nodes.push(custom)
    setTemplateParameter(doc, 'title', '杭州')
    expect(doc.nodes.some((node) => node.type === 'text' && node.content === '杭州')).toBe(true)
    expect(doc.nodes.at(-1)).toBe(custom)
    expect(doc.nodes[0].locked).toBe(true)
    detachTemplate(doc)
    expect(doc.templateBinding).toBeUndefined()
    expect(doc.nodes[0].locked).toBe(false)
    expect(doc.nodes.at(-1)?.locked).toBe(true)
  })

  it('生成有效的独立 SVG 1.1 并保留矢量文本', async () => {
    const doc = instantiateTemplate(templates[0])
    const source = new DOMParser().parseFromString(renderToStaticMarkup(<SignSvgRenderer doc={doc} />), 'image/svg+xml')
    expect(source.querySelector('parsererror')).toBeNull()
    const svg = await toSvg(source.documentElement as unknown as SVGSVGElement)
    const xml = new DOMParser().parseFromString(serializeSvg(svg), 'image/svg+xml')
    expect(xml.querySelector('parsererror')).toBeNull()
    expect(xml.documentElement.getAttribute('version')).toBe('1.1')
    expect(xml.querySelector('text')).toBeTruthy()
    expect(sizeForExport(doc, { width: 480, scale: 1 })).toEqual({ width: 480, height: 270 })
    expect(() => sizeForExport(doc, { width: 20000, scale: 1 })).toThrow()
  })
})

describe('Minecraft 兼容', () => {
  it('支持 40 个图案、所有别名与 7×7 范围', () => {
    expect(patterns).toHaveLength(40)
    for (const pattern of patterns) {
      for (const name of [pattern.name, ...pattern.aliases]) expect(resolvePattern(name.toUpperCase())).toBe(pattern)
      for (const [a, b, c, d] of pattern.rectangles) {
        expect(a >= 0 && b >= 0 && c <= 7 && d <= 7 && a < c && b < d).toBe(true)
      }
    }
    expect(resolvePattern('al')?.rectangles).toEqual([[0,3,7,4], [2,1,3,3], [1,2,2,3], [1,4,2,5], [2,4,3,6]])
  })

  it('解析 lenient JSON、NBT 文本样式、矩形、图案和贴图', () => {
    expect(parseMcText('-json {text: 一段文本, color: red, bold: true, extra: [{text: " A", italic: true}]}')).toEqual({
      type: 'text', content: '一段文本 A',
      runs: [{ text: '一段文本', color: '#ff5555', bold: true }, { text: ' A', color: '#ff5555', bold: true, italic: true }],
    })
    expect(parseMcText("-nbt {sprite: 'block/stone'}")).toEqual({ type: 'image', source: '/textures/backgrounds/pale_stone.png' })
    expect(parseMcText('-rect 32 16')).toEqual({ type: 'shape', width: 32, height: 16 })
    expect(parseMcText('-pattern al')).toEqual({ type: 'mc-pattern', pattern: 'arrow-left' })
    expect(parseMcText('-texture minecraft:block/stone')).toEqual({ type: 'image', source: '/textures/backgrounds/pale_stone.png' })
    expect(() => parseMcText('-pattern unknown')).toThrow()
    expect(() => parseMcText('-rect 0 NaN')).toThrow()
  })
})

describe('.sign 迁移和历史', () => {
  it('打开 Flutter v1 并保持 v2 往返', () => {
    const original = { version: 1, name: '旧站牌', canvasMode: 'minecraft', theme: 'minecraft', blocksWidth: 4,
      blocksHeight: 1, pixelsPerBlock: 64, backgroundType: 'woodPlanks', lines: [
        { type: 'pattern', content: 'al', offsetX: -.125, color: '#aabbccff', visible: true },
        { type: 'json', content: '{text: 欢迎}', size: 12, visible: false },
      ] }
    const doc = deserializeSign(JSON.stringify(original))
    expect(doc.version).toBe(2)
    expect(doc.boardStyle.texture).toBe('pale_planks')
    expect(doc.nodes[0]).toMatchObject({ type: 'mc-pattern', pattern: 'arrow-left', color: '#aabbccff' })
    expect(doc.nodes[1]).toMatchObject({ type: 'text', content: '欢迎', visible: false })
    expect(deserializeSign(serializeSign(doc))).toEqual(doc)
    expect(() => deserializeSign('{"version":3}')).toThrow()
    expect(() => deserializeSign('{"version":2,"nodes":[]}')).toThrow()
  })

  it('按标签隔离历史，合并拖拽，限制 50 步', () => {
    useWorkspace.setState({ view: 'home', activeKey: undefined, tabs: [] })
    const store = useWorkspace.getState
    store().open(createDocument('甲'))
    const first = activeTab(store())!.key
    store().begin()
    store().edit((doc) => { doc.name = '乙' })
    store().edit((doc) => { doc.name = '丙' })
    store().commit()
    expect(activeTab(store())?.past).toHaveLength(1)
    store().open(createDocument('独立标签'))
    expect(activeTab(store())?.past).toHaveLength(0)
    store().activate(first)
    store().undo()
    expect(activeTab(store())?.document.name).toBe('甲')
    store().redo()
    expect(activeTab(store())?.document.name).toBe('丙')
    store().begin()
    store().edit((doc) => { doc.name = '临时' })
    store().cancel()
    expect(activeTab(store())?.document.name).toBe('丙')
    for (let i = 0; i < 55; i++) store().edit((doc) => { doc.name = String(i) })
    expect(activeTab(store())?.past).toHaveLength(50)
  })
})

describe('画布几何', () => {
  it('从左侧增加方块后保留图层尺寸和绑定模板位置', () => {
    const template = templates.find(({ id }) => id === 'mc-left-two')!
    const doc = instantiateTemplate(template)
    const original = doc.nodes[0]
    const x = original.x
    resizeBlockEdge(doc, 'left', 1)
    expect(doc.blocksWidth).toBe(4)
    expect(doc.width).toBe(512)
    expect(doc.nodes[0].x).toBe(x + 128)
    setTemplateParameter(doc, 'title', '新标题')
    expect(doc.nodes[0]).toMatchObject({ content: '新标题', x: x + 128, width: original.width })
  })

  it('吸附画板中心和对齐边缘，并返回参考线', () => {
    const snap = findSnap({ x: 24, y: 47, width: 24, height: 20 },
      [{ x: 0, y: 0, width: 100, height: 100 }], { x: 4, y: 4 })
    expect(snap.delta).toEqual({ x: 2, y: 3 })
    expect(snap.guides).toEqual([{ axis: 'x', value: 50 }, { axis: 'y', value: 50 }])
  })
  it('使用旋转后的局部轴缩放图层', () => {
    const result = resizeBox({ x: 0, y: 0, width: 10, height: 10, rotation: 90 }, [1, 0], { x: 0, y: 10 }, false)
    expect(result).toMatchObject({ x: -5, y: 5, width: 20, height: 10 })
  })
})

describe('v2.1 图形资产与五大标准精修', () => {
  it('内置 60+ 实心剪影标准 SVG 象形符号并可正常渲染', () => {
    expect(pictograms.length).toBeGreaterThanOrEqual(60)
    const ids = new Set(pictograms.map((p) => p.id))
    expect(ids.size).toBe(pictograms.length)
    for (const item of pictograms) {
      expect(item.paths.length, item.id).toBeGreaterThan(0)
      for (const path of item.paths) expect(path.d.trim().startsWith('M'), item.id).toBe(true)
    }
    const doc = createDocument('图标测试')
    doc.nodes.push({ ...nodeBase('男厕', { x: 10, y: 10, width: 80, height: 80 }), type: 'pictogram', symbol: 'men', frame: 'square', color: '#ffffff', background: '#005bac' })
    const svg = renderToStaticMarkup(<SignSvgRenderer doc={doc} />)
    expect(svg).toContain('<path')
    expect(svg).not.toMatch(/(?:NaN|Infinity)/)
  })

  it('五大导视标准拥有各自独立的箭头几何与专属构件', () => {
    const arrowSet = new Set(['gb5768', 'shanghai-metro', 'mtr', 'jr', 'minecraft'].map((s) => resolveArrowGeometry(s as any, 'up').d))
    expect(arrowSet.size).toBe(5)

    const jr = instantiateTemplate(templates.find((t) => t.id === 'jr-station')!)
    expect(jr.nodes.some((n) => n.type === 'station-strip' && n.variant === 'jr-band')).toBe(true)
    expect(renderToStaticMarkup(<SignSvgRenderer doc={jr} />)).toContain('Yūrakuchō')

    const sh = instantiateTemplate(templates.find((t) => t.id === 'sh-concourse')!)
    setTemplateParameter(sh, 'lines', '1, 2, 8, 10')
    expect(sh.nodes.filter((n) => n.type === 'badge' && n.kind === 'sh-line-block')).toHaveLength(4)

    const gb = instantiateTemplate(templates.find((t) => t.id === 'gb-expressway-exit')!)
    expect(renderToStaticMarkup(<SignSvgRenderer doc={gb} />)).toContain('<clipPath')
  })

  it('全部 60 套纯矢量可编辑模板、104 个实心符号与所有子变体均合法渲染', () => {
    expect(templates.length).toBe(60)
    expect(templates.filter((t) => t.standard === 'gb5768').length).toBe(32)
    expect(templates.every((t) => Boolean(t.category))).toBe(true)
    expect(pictograms.length).toBe(104)

    for (const [id, key] of [
      ['gb-prohibition', 'kind'],
      ['gb-warning', 'kind'],
      ['gb-mandatory', 'kind'],
      ['gb-road-shield', 'kind'],
      ['gb-service-facility', 'facility'],
      ['gb-tourism-icons', 'kind'],
      ['gb-auxiliary', 'preset'],
    ] as const) {
      const tpl = templates.find((t) => t.id === id)!
      const targetField = tpl.fields.find((f) => f.key === key)!
      for (const opt of targetField.options ?? []) {
        const doc = instantiateTemplate(tpl)
        setTemplateParameter(doc, key, opt.value)
        expect(documentSchema.safeParse(doc).success, `${id}:${opt.value}`).toBe(true)
        const svg = renderToStaticMarkup(<SignSvgRenderer doc={doc} />)
        expect(svg, `${id}:${opt.value}`).not.toMatch(/(?:NaN|Infinity)/)
      }
    }

    // Verify vertical signs (JR pillar & GB vertical street sign) & editable place/altitude signs
    const pillar = instantiateTemplate(templates.find((t) => t.id === 'jr-pillar')!)
    expect(renderToStaticMarkup(<SignSvgRenderer doc={pillar} />)).toContain('新')
    const vStreet = instantiateTemplate(templates.find((t) => t.id === 'gb-street-vertical')!)
    setTemplateParameter(vStreet, 'title', '长安街')
    expect(renderToStaticMarkup(<SignSvgRenderer doc={vStreet} />)).toContain('长')
  })
})



describe('v3.0 Sign Studio 四大设计器核心引擎', () => {
  it('导向标志积木流式分组发动机支持 +/- 拆分合并、排序、对齐与全预置渲染', () => {
    const doc = createMainSign('测试导向', 'shanghai')
    const b1 = block({ type: 'arrow', system: 'shanghai', dir: 'left' })
    const b2 = block({ type: 'line-badge', system: 'shanghai', variant: 'sh-square', code: '2', cn: '2号线', en: 'Line 2', color: '#97d700' })
    const b3 = block({ type: 'text', layout: '1cn-1en', cn: '换乘', en: 'Transfer', align: 'left' })
    doc.faces[0].groups = [group([b1, b2, b3], 'left')]

    // Split after b1 -> 2 groups: [b1] and [b2, b3]
    doc.faces[0].groups = toggleDividerBetween(doc.faces[0].groups, 0)
    expect(doc.faces[0].groups).toHaveLength(2)
    expect(doc.faces[0].groups[0].items).toHaveLength(1)
    expect(doc.faces[0].groups[1].items).toHaveLength(2)

    // Merge back -> 1 group of 3
    doc.faces[0].groups = toggleDividerBetween(doc.faces[0].groups, 0)
    expect(doc.faces[0].groups).toHaveLength(1)
    expect(doc.faces[0].groups[0].items).toHaveLength(3)

    moveBlockInFace(doc.faces[0], b3.id, -1)
    expect(doc.faces[0].groups[0].items[1].id).toBe(b3.id)

    // Drag-to-insert & drag-to-reorder by flat index
    const b4 = block({ type: 'exit-badge', style: 'sh-yellow', code: '6' })
    insertBlockAtFlatIndex(doc.faces[0], b4, 0)
    expect(doc.faces[0].groups[0].items[0].id).toBe(b4.id)
    moveBlockToFlatIndex(doc.faces[0], b4.id, 4)
    expect(doc.faces[0].groups[0].items.at(-1)?.id).toBe(b4.id)

    setGroupAlignInFace(doc.faces[0], doc.faces[0].groups[0].id, 'equidistant')
    const layout = computeFaceLayout(doc.faces[0], '1x8')
    expect(layout.width).toBe(1280)
    expect(layout.blocks).toHaveLength(4)
    expect(layout.dividers).toHaveLength(3)

    // All 12 presets & all 15 stations render clean vector SVG
    expect(mainSignPresets.length).toBeGreaterThanOrEqual(12)
    for (const preset of mainSignPresets) {
      const pDoc = instantiateMainSignPreset(preset)
      const svg = renderToStaticMarkup(<MainSignSvg doc={pDoc} showDividers />)
      expect(svg, preset.id).toContain('<svg')
      expect(svg, preset.id).not.toMatch(/(?:NaN|Infinity)/)
    }
    for (const st of stationDatabase) {
      const sDoc = buildMainSignFromStation(st)
      const svg = renderToStaticMarkup(<MainSignSvg doc={sDoc} />)
      expect(svg, st.id).not.toMatch(/(?:NaN|Infinity)/)
    }
  })

  it('墙面三模块设计器支持长牌/短白/短彩与四大体系完整渲染', () => {
    const specs: WallSpec[] = ['tall', 'short-white', 'short-color']
    const systems: TransitSystem[] = ['shanghai', 'mtr', 'jr', 'beijing']
    for (const sys of systems) {
      for (const spec of specs) {
        const doc = createWallSign(`${sys}-${spec}`, sys)
        doc.spec = spec
        const svg = renderToStaticMarkup(<WallSignSvg doc={doc} activeModule="middle" />)
        expect(svg, `${sys}:${spec}`).toContain('<svg')
        expect(svg, `${sys}:${spec}`).not.toMatch(/(?:NaN|Infinity)/)
      }
    }
  })

  it('站名站牌设计器支持全部 6 套模板、多交路双色带、终点站与车站库导入', () => {
    const templates6 = Object.keys(stationTemplateMeta) as StationTemplateId[]
    expect(templates6).toHaveLength(6)
    for (const tpl of templates6) {
      const doc = createStationSign(`test-${tpl}`, tpl)
      const svg = renderToStaticMarkup(<StationSignSvg doc={doc} />)
      expect(svg, tpl).toContain('<svg')
      expect(svg, tpl).not.toMatch(/(?:NaN|Infinity)/)

      // Terminus variant
      doc.isTerminus = true
      const termSvg = renderToStaticMarkup(<StationSignSvg doc={doc} />)
      expect(termSvg, `${tpl}:terminus`).not.toMatch(/(?:NaN|Infinity)/)
    }

    // Verify Beijing multi-branch dual-ribbon station (郭公庄)
    const ggz = stationDatabase.find((s) => s.id === 'bj-ggz')!
    const ggzDoc = buildStationDocFromRecord(ggz)
    expect(ggzDoc.multiBranch).toBe(true)
    const ggzSvg = renderToStaticMarkup(<StationSignSvg doc={ggzDoc} />)
    expect(ggzSvg).toContain('郭公庄')
    expect(ggzSvg).toContain('白盆窑')
    expect(ggzSvg).toContain('丰台科技园')
    expect(ggzSvg).not.toMatch(/(?:NaN|Infinity)/)
  })

  it('.sign v3 文档可无损序列化往返，同时保持 v2 兼容', () => {
    const ms = instantiateMainSignPreset(mainSignPresets[0])
    const wall = createWallSign('墙面测试', 'mtr')
    const sta = createStationSign('站牌测试', 'jr-east')
    for (const doc of [ms, wall, sta]) {
      const json = serializeStudioDoc(doc)
      expect(deserializeStudioDoc(json)).toEqual(doc)
    }
    const v2 = createDocument('自由画布测试')
    expect(deserializeStudioDoc(serializeStudioDoc(v2))).toEqual(v2)
  })
})

describe('偏好设置、动态强调色与字体系统', () => {
  it('正确计算明暗强调色前景字色并容错解析配置 JSON', () => {
    expect(Object.keys(surfaceThemes)).toHaveLength(4)
    expect(accentPresets).toHaveLength(8)
    expect(normalizeHex('f59e0b')).toBe('#F59E0B')
    expect(normalizeHex('#abc')).toBe('#AABBCC')
    expect(normalizeHex('invalid')).toBeNull()

    // Bright accents (silver / amber) must pick dark ink; dark blue picks white ink
    expect(computeAccentTokens('#E5E7EB').ink).toBe('#111215')
    expect(computeAccentTokens('#F59E0B').ink).toBe('#111215')
    expect(computeAccentTokens('#3B82F6').ink).toBe('#FFFFFF')

    expect(parseSettingsJson('{broken')).toEqual(defaultSettings)
    const parsed = parseSettingsJson(JSON.stringify({ surface: 'studio-gray', accent: '#F59E0B', uiScale: 110 }))
    expect(parsed.surface).toBe('studio-gray')
    expect(parsed.accent).toBe('#F59E0B')
    expect(parsed.uiScale).toBe(110)
  })

  it('默认优先使用内置思源黑体，并支持按导视体系覆盖字体', () => {
    useSettings.getState().reset()
    expect(resolveUiFontStack('noto-sans-sc')).toContain('"Noto Sans SC"')
    expect(fontFamily('', 'shanghai-metro', 'modern')).toMatch(/^"Noto Sans SC"/)

    useSettings.getState().setSignFontOverride('beijing', 'HarmonyOS Sans SC')
    expect(fontFamily('', 'shanghai-metro', 'modern', 'beijing')).toMatch(/^"HarmonyOS Sans SC"/)
    expect(fontFamily('', 'shanghai-metro', 'modern')).toMatch(/^"Noto Sans SC"/)

    useSettings.getState().reset()
    expect(useSettings.getState().settings.signFontOverrides).toEqual({})
  })
})
