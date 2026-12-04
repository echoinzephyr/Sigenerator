import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { fontFamily, mtrLatin } from './assets/fonts'
import { findPictograms, getPictogramTier, pictograms, pictogramsById, systemFeaturedPictograms, transitPictograms } from './assets/pictograms'
import { PictogramGroups } from './components/ui/PictogramGroups'
import { SignSvgRenderer } from './renderer/SignSvgRenderer'
import { serializeSvg, sizeForExport, toSvg } from './renderer/exportEngine'
import { resolveArrowGeometry } from './standards/arrows'
import { computeGbBoardMetrics, GB_CATEGORIES, GB_COLORS, GB_SPEED_IDS, GB_SPEED_SPECS, gbSpeedTier } from './standards/gb5768Spec'
import { patterns, resolvePattern } from './standards/minecraft/patterns'
import { detachTemplate, instantiateTemplate, jrColors, mtrColors, setTemplateParameter, shanghaiColors, templates, templatesById } from './standards/registry'
import {
  accentPresets, computeAccentTokens, defaultSettings, normalizeHex,
  parseSettingsJson, resolveUiFontStack, surfaceThemes, useSettings,
} from './store/settingsStore'
import { activeTab, useWorkspace } from './store/workspaceStore'
import { createDocument, documentSchema, nodeBase, resizeBlockEdge, type SceneNode } from './types/document'
import { parseMcText } from './utils/mcTextParser'
import { deserializeSign, deserializeStudioDoc, serializeSign, serializeStudioDoc } from './utils/signFileFormat'
import { findSnap, resizeBox } from './utils/snapEngine'
import { findLine, jrThreeLetterCodes, linesBySystem, stationDatabase } from './studio/data/stationDatabase'
import { GbSignSvg } from './studio/gbsign/GbSignSvg'
import { findGbSigns, gbCatalog, gbServiceFacilities } from './studio/gbsign/gbCatalog'
import { buildGbSignScene, getGbSignDimensions } from './studio/gbsign/gbLayout'
import { useStudio } from './studio/store/studioStore'
import { BlockSvg, MainSignSvg } from './studio/mainsign/MainSignSvg'
import {
  computeFaceLayout, insertBlockAtFlatIndex, moveBlockInFace, moveBlockToFlatIndex,
  setGroupAlignInFace, toggleDividerBetween,
} from './studio/mainsign/layoutEngine'
import { buildMainSignFromStation, instantiateMainSignPreset, mainSignPresets } from './studio/mainsign/presets'
import { buildStationDocFromRecord } from './studio/stasign/StationSignEditor'
import { StationSignSvg } from './studio/stasign/StationSignSvg'
import {
  block, createGbSign, createMainSign, createStationSign, createWallSign, group, isGbSign, jrTrainTypes, stationTemplateMeta,
  type StationTemplateId, type TransitSystem, type WallSpec,
} from './studio/types/studio'
import { WallSignSvg } from './studio/wall/WallSignSvg'
import { instantiateWallSignPreset, wallSignPresets } from './studio/wall/presets'

const newTransitTemplateIds = [
  'sh-totem-pillar', 'sh-exit-directory', 'sh-ac-car', 'sh-platform-hanging', 'sh-transfer-distance', 'sh-white-modern', 'sh-maglev-guide', 'sh-service-notice',
  'mtr-interchange-overhead', 'mtr-exit-directory', 'mtr-first-class', 'mtr-airport-express', 'mtr-lift-directory', 'mtr-cross-boundary', 'mtr-mosaic-direction', 'mtr-safety-notice',
  'jr-station-multi', 'jr-boarding-pos', 'jr-departure-board', 'jr-exit-directory', 'jr-facility-gate', 'jr-pillar-transfer',
]
const pathArities: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 }

describe('导视模板与 SVG', () => {
  it('为五大体系构建可保存和渲染的模板', () => {
    expect(templates).toHaveLength(111)
    for (const template of templates) {
      const doc = instantiateTemplate(template)
      expect(documentSchema.safeParse(doc).success, template.id).toBe(true)
      expect(doc.nodes.length, template.id).toBeGreaterThan(0)
      const markup = renderToStaticMarkup(<SignSvgRenderer doc={doc} />)
      expect(markup).toContain('viewBox="0 0 ' + doc.width + ' ' + doc.height + '"')
      expect(markup, template.id).not.toMatch(/(?:NaN|Infinity)/)
      const svg = new DOMParser().parseFromString(markup, 'image/svg+xml')
      expect(svg.querySelector('parsererror'), template.id).toBeNull()
      if (template.standard !== 'minecraft') expect(svg.querySelector('image'), template.id).toBeNull()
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
  it('全部象形符号使用合法的实心剪影路径，三系专属图标均可检索', () => {
    expect(pictograms).toHaveLength(247)
    const ids = new Set(pictograms.map((p) => p.id))
    expect(ids.size).toBe(pictograms.length)
    for (const item of pictograms) {
      expect(item.paths.length, item.id).toBeGreaterThan(0)
      for (const path of item.paths) {
        const commands = path.d.trim().split(/(?=[MLHVCSQTAZ])/i)
        expect(commands[0], item.id).toMatch(/^M/i)
        for (const command of commands) {
          const args = command.slice(1)
          const number = /[-+]?(?:\d*\.\d+|\d+\.?)(?:e[-+]?\d+)?/gi
          const params = args.match(number)?.map(Number) ?? []
          const arity = pathArities[command[0].toUpperCase()]
          expect(args.replace(number, '').trim(), `${item.id} ${command}`).toMatch(/^[,\s]*$/)
          expect(params.every(Number.isFinite), `${item.id} ${command}`).toBe(true)
          if (arity === 0) expect(params).toHaveLength(0)
          else expect(params.length >= arity && params.length % arity === 0, `${item.id} ${command}`).toBe(true)
          if (arity === 7) {
            for (let i = 0; i < params.length; i += 7) {
              expect(params.slice(i, i + 2).every((radius) => radius >= 0), item.id).toBe(true)
              expect(params.slice(i + 3, i + 5).every((flag) => flag === 0 || flag === 1), item.id).toBe(true)
            }
          }
        }
      }
    }
    expect(transitPictograms).toHaveLength(81)
    for (const [system, count] of [['shanghai', 21], ['mtr', 14], ['jr', 46]] as const) {
      const featured = systemFeaturedPictograms[system]
      expect(featured).toHaveLength(count)
      expect(new Set(featured).size).toBe(count)
      expect(featured.every((id) => transitPictograms.some((glyph) => glyph.id === id))).toBe(true)
    }
    expect(findPictograms('mtr airport').map(({ id }) => id)).toEqual(['mtr-airport-express'])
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

  it('保留五类模板并合法渲染各标准的关键子变体', () => {
    expect(templatesById.size).toBe(111)
    for (const [standard, count] of [['gb5768', 50], ['shanghai-metro', 23], ['mtr', 16], ['jr', 14], ['minecraft', 8]] as const) {
      expect(templates.filter((t) => t.standard === standard)).toHaveLength(count)
    }
    expect(templates.every((t) => Boolean(t.category))).toBe(true)

    for (const [id, key] of [
      ['gb-prohibition', 'kind'],
      ['gb-warning', 'kind'],
      ['gb-mandatory', 'kind'],
      ['gb-road-shield', 'kind'],
      ['gb-service-facility', 'facility'],
      ['gb-tourism-icons', 'kind'],
      ['gb-auxiliary', 'preset'],
      ['gb-notice', 'entry'],
      ['gb-vehicle-prohibition', 'entry'],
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
    expect(renderToStaticMarkup(<SignSvgRenderer doc={pillar} />)).toContain('>は</text>')
    setTemplateParameter(pillar, 'title', '新宿')
    setTemplateParameter(pillar, 'ruby', '')
    expect(renderToStaticMarkup(<SignSvgRenderer doc={pillar} />)).toContain('>新</text>')
    const vStreet = instantiateTemplate(templates.find((t) => t.id === 'gb-street-vertical')!)
    setTemplateParameter(vStreet, 'title', '长安街')
    expect(renderToStaticMarkup(<SignSvgRenderer doc={vStreet} />)).toContain('长')
  })

  it('新增的 22 套轨交模板可重排文本、线路、方向及配色参数', () => {
    for (const id of newTransitTemplateIds) {
      const template = templatesById.get(id)!
      const doc = instantiateTemplate(template)
      const originalNodes = doc.nodes
      for (const field of template.fields) {
        const value = typeof field.value === 'boolean' ? !field.value
          : field.options ? field.options.find((option) => option.value !== field.value)?.value ?? field.value
            : field.key === 'lines' ? '1, 8, 磁浮' : '試作 09'
        setTemplateParameter(doc, field.key, value)
        expect(doc.templateBinding?.params[field.key], `${id}:${field.key}`).toBe(value)
        expect(documentSchema.safeParse(doc).success, `${id}:${field.key}`).toBe(true)
      }
      expect(doc.nodes, id).not.toEqual(originalNodes)
      expect(new Set(doc.nodes.map((node) => node.id)).size, id).toBe(doc.nodes.length)
      expect(doc.nodes.every((node) => node.type !== 'image'), id).toBe(true)
      expect(renderToStaticMarkup(<SignSvgRenderer doc={doc} />), id).not.toMatch(/(?:NaN|Infinity)/)
      expect(deserializeSign(serializeSign(doc))).toEqual(doc)
    }
    const mosaic = instantiateTemplate(templatesById.get('mtr-mosaic-direction')!)
    setTemplateParameter(mosaic, 'station', 'mtr-kot')
    setTemplateParameter(mosaic, 'mosaic', false)
    expect(mosaic.boardStyle).toMatchObject({ color: '#68b5e2', mosaic: false })
    const distance = instantiateTemplate(templatesById.get('sh-transfer-distance')!)
    setTemplateParameter(distance, 'minutes', '7')
    setTemplateParameter(distance, 'meters', '420')
    setTemplateParameter(distance, 'direction', 'down-left')
    expect(distance.nodes.some((node) => node.type === 'arrow' && node.direction === 'down-left')).toBe(true)
    expect(renderToStaticMarkup(<SignSvgRenderer doc={distance} />)).toContain('约 7 分钟 · 420 m')

    const totem = instantiateTemplate(templatesById.get('sh-totem-pillar')!)
    const totemSvg = new DOMParser().parseFromString(renderToStaticMarkup(<SignSvgRenderer doc={totem} />), 'image/svg+xml')
    const maglevText = Array.from(totemSvg.querySelectorAll('text')).find((node) => node.textContent === '磁浮')!
    expect(Number(maglevText.getAttribute('font-size')) * 2).toBeLessThan(68)
  })
})

describe('GB 5768.2—2022', () => {
  function xml(markup: string) {
    expect(markup).not.toMatch(/(?:NaN|Infinity)/)
    const parsed = new DOMParser().parseFromString(markup, 'image/svg+xml')
    expect(parsed.querySelector('parsererror')).toBeNull()
    expect(parsed.documentElement.localName).toBe('svg')
    expect(parsed.querySelector('image')).toBeNull()
    return parsed
  }

  it('按表 3、表 7、表 8 和图 3 计算尺寸，保持字距和路径尺寸单位一致', () => {
    expect(GB_COLORS.green).toBe('#006B44')
    expect([39, 40, 70, 71, 99, 100, 120].map(gbSpeedTier)).toEqual([
      'under40', '40-70', '40-70', '71-99', '71-99', '100-120', '100-120',
    ])
    const tiers = GB_SPEED_IDS.map((id) => GB_SPEED_SPECS[id])
    expect(tiers.map((spec) => spec.hRange)).toEqual([[250, 300], [350, 500], [500, 600], [600, 700]])
    expect(tiers.map((spec) => spec.diameter)).toEqual([600, 800, 1000, 1200])
    expect(tiers.map((spec) => spec.triangleSide)).toEqual([700, 900, 1100, 1300])
    expect(tiers.map((spec) => [spec.triangleEdge, spec.triangleMargin, spec.triangleRadius])).toEqual([
      [50, 4, 30], [65, 6, 40], [80, 8, 50], [90, 10, 60],
    ])
    for (const [i, tier] of GB_SPEED_IDS.entries()) {
      const m = computeGbBoardMetrics(tier, ['苏州', '上海'])
      expect(m.h).toBe([300, 400, 500, 600][i])
      expect([m.latinHeight, m.digitHeight, m.b, m.c, m.R]).toEqual([m.h / 2, m.h, m.h / 10, m.h / 10, m.h * .4])
      expect(m.heightMm).toBe(2 * m.inset + 2 * m.h + m.rowGap)
      expect(m.widthMm * m.svgPerMm).toBeCloseTo(m.width, 1)
      expect(m.clearance).toBe(m.h / 2)
      expect(m.rowGap).toBe(m.h * .4)
      const circle = getGbSignDimensions({ ...createGbSign('prohibition-39'), speed: tier })
      expect([circle.widthMm, circle.c, circle.b]).toEqual([tiers[i].diameter, tiers[i].circleEdge, tiers[i].circleMargin])
    }
    const highPost = getGbSignDimensions(createGbSign('expressway-62'))
    expect([highPost.widthMm, highPost.heightMm]).toEqual([700, 480])
  })

  it('索引八类、2022 年新增项目和高速与指示的查询别名', () => {
    expect(gbCatalog.length).toBeGreaterThanOrEqual(165)
    expect(new Set(gbCatalog.map((entry) => entry.id)).size).toBe(gbCatalog.length)
    expect(new Set(gbCatalog.map((entry) => entry.category)).size).toBe(GB_CATEGORIES.length)
    expect(findGbSigns('警　28')[0]?.name).toBe('过水路面或漫水桥')
    expect(findGbSigns('指1')[0]?.code).toBe('示 1')
    expect(findGbSigns('高 14')[0]?.code).toBe('路 42')
    expect(findGbSigns('过水', 'warning')).toHaveLength(1)
    expect(findGbSigns('告', 'notice')).toHaveLength(17)
    expect(findGbSigns('', 'warning', true).map((entry) => entry.code)).toEqual(['警 14', '警 37', '警 47'])
    expect(findGbSigns('2022 新增 充电站')[0]?.code).toBe('路 12e')
    expect(findGbSigns('禁 43')[0]?.name).toBe('区域限制速度')
  })

  it('逐项渲染有效矢量标志、下挂辅助牌和尺寸线，并支持转为自由图层', () => {
    for (const entry of gbCatalog) {
      if (entry.symbol) expect(pictogramsById.has(entry.symbol), entry.id).toBe(true)
      const doc = createGbSign(entry.id)
      const single = buildGbSignScene(doc)
      expect(documentSchema.safeParse(single).success, entry.id).toBe(true)
      const clean = xml(renderToStaticMarkup(<GbSignSvg doc={doc} />))
      expect(clean.querySelectorAll('g').length, entry.id).toBeGreaterThan(0)
      expect(clean.documentElement.textContent).not.toContain('×')

      doc.dimensions = true
      doc.auxiliary = { entryId: 'auxiliary-20', text: '200 m\n7:30–18:30', direction: 'left-right' }
      const combined = buildGbSignScene(doc)
      expect(documentSchema.safeParse(combined).success, entry.id).toBe(true)
      expect(combined.nodes.some((node) => node.type === 'arrow' && node.direction === 'left-right')).toBe(true)
      const drawing = xml(renderToStaticMarkup(<GbSignSvg doc={doc} />))
      expect(drawing.documentElement.textContent).toContain('200 m')
      expect(drawing.documentElement.textContent).toMatch(/×.*mm.*h .*c .*b .*R /)
      expect(getGbSignDimensions(doc).heightMm).toBeGreaterThan(getGbSignDimensions(createGbSign(entry.id)).heightMm)
      const withoutOverlay = xml(renderToStaticMarkup(<GbSignSvg doc={doc} dimensions={false} />))
      expect(withoutOverlay.documentElement.textContent).toContain('200 m')
      expect(withoutOverlay.documentElement.textContent).not.toContain('×')
    }
  }, 20000)

  it('为全部符号输出实心 SVG 路径', () => {
    const doc = createDocument('符号', 'gb5768')
    doc.nodes = pictograms.map((item, index) => ({
      ...nodeBase(item.name, { x: (index % 16) * 50, y: Math.floor(index / 16) * 50, width: 50, height: 50 }, item.id),
      type: 'pictogram', symbol: item.id, frame: 'none', color: GB_COLORS.black,
    }))
    const svg = xml(renderToStaticMarkup(<SignSvgRenderer doc={doc} />))
    const paths = [...svg.querySelectorAll('path')]
    expect(paths).toHaveLength(pictograms.reduce((count, item) => count + item.paths.length, 0))
    for (const path of paths) expect(path.getAttribute('d')).toMatch(/^M[\dMmLlHhVvCcSsQqTtAaZzEe+.,\s-]+$/)
  })

  it('重排 2–5 个目的地与车道，动态切换设施、里程和限制值', () => {
    const names = ['苏州', '无锡', '上海', '芜湖', '南京']
    for (let count = 2; count <= 5; count++) {
      const guide = createGbSign('road-guide-8')
      guide.rows = names.slice(0, count).map((name, i) => ({ name, distance: `${i + 4} km`, direction: 'up' }))
      const gantry = createGbSign('expressway-example-gantry')
      gantry.lanes = names.slice(0, count).map((name, i) => ({ name, value: String(80 + i * 10), direction: 'down-right' }))
      const rendered = xml(renderToStaticMarkup(<GbSignSvg doc={guide} />))
      expect(rendered.querySelectorAll('text')).toHaveLength(count * 3)
      expect(buildGbSignScene(gantry).nodes.filter((node) => node.type === 'arrow')).toHaveLength(count)
    }
    const service = createGbSign('expressway-75')
    service.facilities = gbServiceFacilities.map(({ id }) => id)
    const icons = () => buildGbSignScene(service).nodes.filter((node) => node.type === 'pictogram')
    expect(icons()).toHaveLength(gbServiceFacilities.length)
    service.facilities = []
    expect(icons()).toHaveLength(0)
    expect(xml(renderToStaticMarkup(<GbSignSvg doc={createGbSign('expressway-62')} />)).documentElement.textContent).toContain('K128')
    expect(xml(renderToStaticMarkup(<GbSignSvg doc={createGbSign('prohibition-35')} />)).documentElement.textContent).toContain('3m')
    expect(xml(renderToStaticMarkup(<GbSignSvg doc={createGbSign('prohibition-38')} />)).documentElement.textContent).toContain('10t')
  })

  it('无损往返保存 GB v3，并在工作室历史中撤销和重做编辑', () => {
    const doc = createGbSign('expressway-75')
    doc.dimensions = true
    doc.auxiliary = { entryId: 'auxiliary-6', text: '', direction: 'left' }
    doc.facilities = ['gb-hydrogen', 'gb-cng']
    expect(deserializeStudioDoc(serializeStudioDoc(doc))).toEqual(doc)
    expect(isGbSign(doc)).toBe(true)
    expect(() => deserializeStudioDoc(JSON.stringify({ ...doc, entryId: 'missing' }))).toThrow()
    expect(() => deserializeStudioDoc(JSON.stringify({ ...doc, lanes: [] }))).toThrow()
    expect(parseSettingsJson(JSON.stringify({ ...defaultSettings, defaultDesigner: 'gbsign' })).defaultDesigner).toBe('gbsign')

    const store = useStudio.getState
    store().openDoc(doc)
    const key = store().activeKey!
    const current = () => store().tabs.find((tab) => tab.key === key)?.document
    try {
      store().editGb((draft) => { draft.text = '金山服务区' })
      expect(current()).toMatchObject({ text: '金山服务区' })
      store().undo()
      expect(current()).toBe(doc)
      store().redo()
      expect(current()).toMatchObject({ text: '金山服务区' })
    } finally {
      store().close(key)
    }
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

    expect(mainSignPresets).toHaveLength(28)
    expect(new Set(mainSignPresets.map(({ id }) => id)).size).toBe(mainSignPresets.length)
    for (const preset of mainSignPresets) {
      const pDoc = instantiateMainSignPreset(preset)
      pDoc.dualFace = true
      const svg = renderToStaticMarkup(<MainSignSvg doc={pDoc} showDividers />)
      expect(svg, preset.id).toContain('<svg')
      expect(svg, preset.id).not.toMatch(/NaN|Infinity|<image/)
      expect(deserializeStudioDoc(serializeStudioDoc(pDoc))).toEqual(pDoc)
    }
  })

  it('渲染可编辑的月台圆号、四种 JR 列车种别与换乘步行标签', () => {
    const mtr = createMainSign('港鐵月台', 'mtr')
    mtr.faces[0].groups = [group([block({ type: 'mtr-platform-circle', code: '12', color: '#00888a' })])]
    const mtrSvg = renderToStaticMarkup(<MainSignSvg doc={mtr} />)
    expect(mtrSvg).toMatch(/<circle[^>]*fill="#00888a"/)
    expect(mtrSvg).toContain('>12</text>')

    const jr = createMainSign('列車種別', 'jr')
    const services = Object.keys(jrTrainTypes) as (keyof typeof jrTrainTypes)[]
    jr.faces[0].groups = [group(services.map((service) => block({ type: 'jr-train-type', service })))]
    const jrSvg = renderToStaticMarkup(<MainSignSvg doc={jr} />)
    for (const service of services) expect(jrSvg).toContain(`>${service}</text>`)

    const sh = createMainSign('换乘距离', 'shanghai')
    sh.faces[0].groups = [group([block({ type: 'transfer-walk', minutes: '3', distance: '180', color: '#bfd8ef' })])]
    expect(renderToStaticMarkup(<MainSignSvg doc={sh} />)).toContain('约 3 分钟 · 180 m')
    for (const doc of [mtr, jr, sh]) {
      expect(deserializeStudioDoc(serializeStudioDoc(doc))).toEqual(doc)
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
    expect(wallSignPresets.map(({ system }) => system)).toEqual(systems)
    for (const preset of wallSignPresets) {
      const doc = instantiateWallSignPreset(preset)
      const svg = renderToStaticMarkup(<WallSignSvg doc={doc} />)
      expect(svg, preset.id).toContain('<path')
      expect(svg, preset.id).not.toMatch(/NaN|Infinity|<image/)
      expect(deserializeStudioDoc(serializeStudioDoc(doc))).toEqual(doc)
    }
  })

  it('站名站牌设计器渲染全部 10 套模板、多交路双色带和终点站', () => {
    const stationTemplates = Object.keys(stationTemplateMeta) as StationTemplateId[]
    expect(stationTemplates).toHaveLength(10)
    for (const tpl of stationTemplates) {
      const doc = createStationSign(`test-${tpl}`, tpl)
      const svg = renderToStaticMarkup(<StationSignSvg doc={doc} />)
      expect(svg, tpl).toContain(`viewBox="0 0 ${stationTemplateMeta[tpl].width} ${stationTemplateMeta[tpl].height}"`)
      expect(svg, tpl).not.toMatch(/NaN|Infinity|<image/)
      expect(deserializeStudioDoc(serializeStudioDoc(doc))).toEqual(doc)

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

  it('导入 40 座车站、完整线路库、JR 都区标记与港铁车站色', () => {
    const sh = linesBySystem('shanghai')
    expect(sh.map(({ code }) => code)).toEqual([...Array.from({ length: 23 }, (_, i) => String(i + 1)), '浦江', '磁浮', '市域机场', '南汇', '金山'])
    expect(sh.slice(-5).map(({ color }) => color)).toEqual(['#9fa0a0', '#00687f', '#727171', '#727171', '#727171'])
    for (const line of sh) expect(shanghaiColors[line.code]).toBe(line.color)
    const mtr = linesBySystem('mtr')
    expect(mtr.map(({ code }) => code)).toEqual(['ISL', 'TWL', 'KTL', 'SIL', 'TKL', 'TCL', 'DRL', 'AEL', 'EAL', 'TML'])
    for (const line of mtr) expect(mtrColors[line.cn]).toBe(line.color)
    const jr = linesBySystem('jr')
    expect(jr.map(({ code }) => code)).toEqual(['JY', 'JC', 'JB', 'JK', 'JT', 'JU', 'JS', 'JA', 'JO', 'JE', 'JI', 'JH', 'JN', 'JJ', 'JL', 'JM', 'JR'])
    for (const line of jr) expect(jrColors[line.cn]).toBe(line.color)

    expect(stationDatabase).toHaveLength(40)
    expect(new Set(stationDatabase.map(({ id }) => id)).size).toBe(40)
    for (const [system, count] of [['shanghai', 12], ['mtr', 12], ['jr', 12], ['beijing', 4]] as const) {
      expect(stationDatabase.filter((station) => station.system === system)).toHaveLength(count)
    }
    for (const station of stationDatabase) {
      const codes = new Set(linesBySystem(station.system).map(({ code }) => code))
      for (const code of [station.primaryLineCode, station.secondaryLineCode, ...station.transfers]) {
        if (code) expect(codes.has(code), `${station.id}:${code}`).toBe(true)
      }
      const stationDoc = buildStationDocFromRecord(station)
      const wayfindingDoc = buildMainSignFromStation(station)
      const stationSvg = renderToStaticMarkup(<StationSignSvg doc={stationDoc} />)
      const wayfindingSvg = renderToStaticMarkup(<MainSignSvg doc={wayfindingDoc} />)
      expect(stationSvg, station.id).toContain(station.stationCn)
      expect(stationSvg + wayfindingSvg, station.id).not.toMatch(/NaN|Infinity|<image/)
      if (station.system === 'mtr') {
        expect(station.stationColor, station.id).toMatch(/^#[\da-f]{6}$/)
        expect(stationSvg, station.id).toContain(`fill="${station.stationColor}"`)
        expect(stationSvg, station.id).toContain('<pattern')
      }
      for (const doc of [stationDoc, wayfindingDoc]) expect(deserializeStudioDoc(serializeStudioDoc(doc))).toEqual(doc)
    }

    const tokyo = buildStationDocFromRecord(stationDatabase.find(({ id }) => id === 'jr-tyo')!)
    expect(tokyo).toMatchObject({ cityZoneMarks: ['山', '区'], stationCodePrefix: 'JY', stationCodeNum: '01', secondaryCodePrefix: 'JC', secondaryCodeNum: '01' })
    const svg = renderToStaticMarkup(<StationSignSvg doc={tokyo} />)
    expect(svg).toMatch(/fill="#ffffff"[^>]*>山<\/text>/)
    expect(svg).toMatch(/fill="#141923"[^>]*>区<\/text>/)
    expect(svg).toContain('>JY</text>')
    expect(svg).toContain('>JC</text>')
    expect(svg.match(/>01<\/text>/g)).toHaveLength(2)
    const yokohama = buildStationDocFromRecord(stationDatabase.find(({ id }) => id === 'jr-yhm')!)
    expect(yokohama.cityZoneMarks).toEqual(['浜'])
    expect(renderToStaticMarkup(<StationSignSvg doc={yokohama} />)).toContain('>浜</text>')

    const longyang = buildStationDocFromRecord(stationDatabase.find(({ id }) => id === 'sh-lyl')!, 'current', 'sh-psd-strip')
    expect(longyang).toMatchObject({ id: 'current', template: 'sh-psd-strip' })
    const strip = new DOMParser().parseFromString(renderToStaticMarkup(<StationSignSvg doc={longyang} />), 'image/svg+xml')
    expect(strip.querySelectorAll('circle')).toHaveLength(5)
    for (const name of ['上海科技馆', '世纪公园', '龙阳路', '张江高科', '金科路']) expect(strip.documentElement.textContent).toContain(name)
  })

  it('.sign v3 文档可无损序列化往返，同时保持 v2 兼容', () => {
    const ms = instantiateMainSignPreset(mainSignPresets[0])
    const wall = createWallSign('墙面测试', 'mtr')
    const sta = createStationSign('站牌测试', 'jr-east')
    for (const doc of [ms, wall, sta]) {
      const json = serializeStudioDoc(doc)
      expect(deserializeStudioDoc(json)).toEqual(doc)
    }
    const legacyStation = createStationSign('原有港鐵站名牌', 'mtr-mosaic')
    delete legacyStation.stationColor
    delete legacyStation.platformNumber
    const reopenedStation = deserializeStudioDoc(serializeStudioDoc(legacyStation))
    expect(reopenedStation).toEqual(legacyStation)
    expect(renderToStaticMarkup(<StationSignSvg doc={legacyStation} />)).toContain(`fill="${legacyStation.primaryColor}"`)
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


describe('官方轨道交通导视校准', () => {
  const parseSvg = (markup: string) => new DOMParser().parseFromString(markup, 'image/svg+xml')
  const textWith = (svg: Document, content: string) =>
    [...svg.querySelectorAll('text')].find((node) => node.textContent === content)

  it('保留全部旧图标 ID，标注规范出处，并在检索时展开非规范符号', () => {
    const legacyIds = `
      subway high-speed-rail rail tram bus brt taxi departures arrivals ferry coach parking bicycle ride-hail
      elevator escalator-up escalator-down stairs restroom men women accessible-restroom baby-care tickets
      gate information lockers waiting-room drinking-water wifi transfer exit entrance emergency-exit
      platform-doors footbridge underpass crosswalk screening baggage-drop wheelchair tactile-paving
      hearing-loop priority-parent priority-senior stroller ramp braille no-smoking no-food no-camera
      no-entry no-pets no-leaning watch-step mind-gap pinch electrical extinguisher aed cctv emergency-phone
      shop help viewpoint directions first-aid announcement lighting facility gb-expressway-icon gb-fuel
      gb-ev-charge gb-restaurant gb-repair gb-scenic gb-hotel gb-crossroad gb-t-junction gb-sharp-left
      gb-sharp-right gb-winding gb-traffic-light gb-roadwork gb-horn gb-steep-slope gb-indoor-parking
      gb-bus-bay gb-tunnel gb-car-wash gb-emergency-bay gb-slippery gb-falling-rocks gb-crosswind gb-railway
      gb-two-way gb-narrow-road gb-bump gb-children gb-animals gb-roundabout-warn gb-hospital gb-camping
      gb-hiking gb-reverse-left gb-reverse-right gb-y-junction gb-uphill gb-downhill gb-narrow-left
      gb-narrow-right gb-narrow-bridge gb-hump-bridge gb-speed-hump gb-dip gb-ford gb-village gb-embankment
      gb-ferry gb-cliff-road gb-livestock gb-e-bike gb-merge-left gb-merge-right gb-queue gb-runaway gb-crash
      gb-car-side gb-truck-side gb-dangerous-truck gb-tricycle gb-motorcycle gb-cart gb-walking gb-tractor
      gb-no-overtake gb-yield-arrows gb-width-arrows gb-axle gb-checkpoint gb-trailer gb-handcart
      gb-priority-road gb-priority-arrows gb-hov gb-reversible-lane gb-headlights gb-dead-end
      gb-runaway-checks gb-cng gb-hydrogen gb-weighing gb-toll-canopy gb-nursery gb-chevron gb-rescue
      gb-cable-car gb-swimming gb-boating gb-skiing gb-fishing gb-horse-riding gb-golf gb-campfire
      gb-seatbelt gb-no-alcohol sh-metro-mark sh-maglev sh-suburban-rail sh-security-check sh-qr-gate
      sh-ticket-machine sh-service-center sh-strong-cool sh-weak-cool sh-boarding-ramp sh-out-transfer
      sh-no-leaning sh-nursing-room sh-bus-hub mtr-mark mtr-airport-express mtr-intown-checkin mtr-octopus
      mtr-first-class mtr-customer-service mtr-accessible-toilet mtr-babycare mtr-taxi mtr-minibus
      mtr-feeder-bus mtr-boundary mtr-no-food mtr-no-smoking jr-ticket-gate jr-fare-adjustment
      jr-midori-madoguchi jr-reserved-machine jr-ic-card jr-coin-locker jr-shinkansen jr-limited-express
      jr-green-car jr-women-only jr-priority-seat jr-mild-ac jr-bus-terminal jr-taxi-stand
    `.trim().split(/\s+/)
    expect(legacyIds).toHaveLength(208)
    expect(legacyIds.filter((id) => !pictogramsById.has(id))).toEqual([])
    for (const p of pictograms) {
      if (getPictogramTier(p) !== 'extended') expect(p.standardRef, p.id).toMatch(/\S/)
    }
    for (const id of ['sh-strong-cool', 'sh-weak-cool', 'sh-qr-gate', 'sh-boarding-ramp', 'sh-out-transfer', 'ride-hail', 'brt']) {
      const glyph = pictogramsById.get(id)!
      expect(getPictogramTier(glyph), id).toBe('extended')
      expect(glyph.standardRef, id).toBeUndefined()
    }
    expect(getPictogramTier(pictogramsById.get('sh-metro-mark')!)).toBe('official-spec')
    expect(getPictogramTier(pictogramsById.get('jr-midori-madoguchi')!)).toBe('official-manual')
    expect(pictograms.filter((p) => p.standardRef?.startsWith('JR東日本 歴史'))).toHaveLength(37)

    const library = (query: string) => renderToStaticMarkup(<PictogramGroups icons={findPictograms(query)} query={query}
      gridClass="icon-grid" renderTile={(p) => <span key={p.id}>{p.name}</span>} />)
    expect(library('')).toMatch(/<details[^>]*open=""[^>]*><summary>规范标准图形符号/)
    expect(library('')).toMatch(/<details class="pictogram-group"><summary>扩展补充图标（非规范）/)
    expect(library('强冷')).toMatch(/<details[^>]*open=""[^>]*><summary>扩展补充图标（非规范）/)
    expect(findPictograms('DB31/T 1104 图B.4')).toEqual(expect.arrayContaining([pictogramsById.get('sh-maglev')]))
  })

  it('使用上海色表、外置号线、黄字出口和市域线路的分隔线', () => {
    expect(linesBySystem('shanghai').slice(18, 23).map(({ code, color, darkText }) => [code, color, Boolean(darkText)])).toEqual([
      ['19', '#f4a57b', true], ['20', '#00a859', false], ['21', '#f5a600', true], ['22', '#562b63', false], ['23', '#9fd17b', true],
    ])
    expect(findLine('shanghai', '磁浮')).toMatchObject({ color: '#00687f', accent: '#c95b1c' })
    for (const code of ['市域机场', '南汇', '金山']) expect(findLine('shanghai', code)).toMatchObject({ color: '#727171', suburban: true })

    const renderBlock = (item: ReturnType<typeof block>) => parseSvg(renderToStaticMarkup(<svg xmlns="http://www.w3.org/2000/svg">
      <BlockSvg item={item} width={650} height={100} fg="#ffffff" subFg="#ffffff" dividerColor="#ffffff" system="shanghai" />
    </svg>))
    const line = renderBlock(block({ type: 'line-badge', system: 'shanghai', variant: 'sh-db-line', code: '2,21', cn: '', en: '', color: '#97d700' }))
    const [single, double] = [...line.querySelectorAll('rect')]
    expect(Number(single.getAttribute('width')) / Number(single.getAttribute('height'))).toBeCloseTo(0.85)
    expect(Number(double.getAttribute('width')) / Number(double.getAttribute('height'))).toBeCloseTo(1)
    expect(Number(textWith(line, '号线')?.getAttribute('x')) / Number(double.getAttribute('height'))).toBeCloseTo(2.2)
    expect(textWith(line, 'Line 2,21')).toBeDefined()

    const exit = renderBlock(block({ type: 'exit-badge', style: 'sh-db-exit', code: '1,3-5' }))
    expect(exit.querySelector('rect')).toBeNull()
    for (const label of ['1,3-5', '出口', 'EXIT']) expect(textWith(exit, label)?.parentElement?.getAttribute('fill')).toBe('#f8b62d')
    const suburban = renderBlock(block({ type: 'line-badge', variant: 'sh-db-line', ...findLine('shanghai', '南汇') }))
    expect(suburban.querySelector('path')?.getAttribute('stroke')).toBe('#ffffff')
    expect(textWith(suburban, '南汇线')).toBeDefined()
    expect(textWith(suburban, 'Nanhui Line')).toBeDefined()
  })

  it('保持上海墙面信息带高度和左右方向的已通过与未通过线路区分', () => {
    const wall = createWallSign('墙面信息带', 'shanghai')
    const dark = parseSvg(renderToStaticMarkup(<WallSignSvg doc={wall} />))
    expect(dark.documentElement.getAttribute('height')).toBe('250')
    expect(dark.querySelector('rect[y="166"]')?.getAttribute('fill')).toBe('#231f20')
    wall.darkLowerStrip = false
    expect(parseSvg(renderToStaticMarkup(<WallSignSvg doc={wall} />)).querySelector('rect[y="166"]')?.getAttribute('fill')).toBe('#ffffff')

    const station = createStationSign('运行方向', 'sh-platform')
    const draws = () => parseSvg(renderToStaticMarkup(<StationSignSvg doc={station} />))
    expect(draws().querySelector('path[stroke="#727171"]')?.getAttribute('d')).toBe('M64 178H480')
    station.direction = 'left'
    const left = draws()
    expect(left.querySelector('path[stroke="#727171"]')?.getAttribute('d')).toBe('M896 178H480')
    expect(left.querySelector('path[stroke="#97d700"]')?.getAttribute('d')).toBe('M480 178H64')
    expect(left.querySelector('circle')?.getAttribute('stroke')).toBe('#231f20')
  })

  it('收录 21 个 JR 三字母码，并绘制四语站名、邻站站号和柱式站号', () => {
    expect(Object.entries(jrThreeLetterCodes).sort()).toEqual(Object.entries({
      東京: 'TYO', 神田: 'KND', 秋葉原: 'AKB', 上野: 'UEN', 日暮里: 'NPR', 池袋: 'IKB', 新宿: 'SJK',
      渋谷: 'SBY', 恵比寿: 'EBS', 大崎: 'OSK', 品川: 'SGW', 浜松町: 'HMC', 新橋: 'SMB', 赤羽: 'ABN',
      浦和: 'URW', 大宮: 'OMY', 大船: 'OFN', 戸塚: 'TTK', 横浜: 'YHM', 武蔵小杉: 'MKG', 川崎: 'KWS',
    }).sort())
    expect(findLine('jr', 'JI')).toMatchObject({ cn: '鶴見線', color: '#ffd400', darkText: true })
    const shinjuku = stationDatabase.find(({ id }) => id === 'jr-sjk')!
    const stationDoc = buildStationDocFromRecord(shinjuku)
    const nameplate = parseSvg(renderToStaticMarkup(<StationSignSvg doc={stationDoc} />))
    const kanji = textWith(nameplate, '新 宿')!
    const ruby = textWith(nameplate, 'しんじゅく')!
    expect(Number(ruby.getAttribute('y'))).toBeGreaterThan(Number(kanji.getAttribute('y')))
    expect(Number(textWith(nameplate, '新宿')?.getAttribute('x'))).toBeGreaterThan(Number(kanji.getAttribute('x')))
    expect(Number(textWith(nameplate, '신주쿠')?.getAttribute('y'))).toBeGreaterThan(Number(textWith(nameplate, '新宿')?.getAttribute('y')))
    expect(textWith(nameplate, '18')?.closest('[data-jr-station-code]')?.textContent).toBe('JY18')

    const main = buildMainSignFromStation(shinjuku)
    const guide = parseSvg(renderToStaticMarkup(<MainSignSvg doc={main} />))
    const tag = textWith(guide, 'SJK')?.closest('[data-jr-station-code]')
    expect(tag?.querySelector('rect')?.getAttribute('fill')).toBe('#1a1818')
    expect(tag?.querySelector('rect[stroke]')?.getAttribute('stroke')).toBe('#9acd32')
    expect(tag?.textContent).toBe('SJKJY17')
    expect(deserializeStudioDoc(serializeStudioDoc(main))).toEqual(main)
    expect(deserializeStudioDoc(serializeStudioDoc(stationDoc))).toEqual(stationDoc)

    const pillarDoc = buildStationDocFromRecord(stationDatabase.find(({ id }) => id === 'jr-hmc')!, undefined, 'jr-pillar')
    const pillar = parseSvg(renderToStaticMarkup(<StationSignSvg doc={pillarDoc} />))
    expect(pillar.querySelector('text[aria-label="はままつちょう"]')?.querySelectorAll('tspan')).toHaveLength(7)
    expect(textWith(pillar, 'HMC')?.closest('[data-jr-station-code]')?.textContent).toBe('HMCJK23')
    for (const label of ['Hamamatsuchō', '滨松町', '하마마츠초']) expect(textWith(pillar, label)).toBeDefined()
    expect(resolveArrowGeometry('jr', 'up-right').d).not.toBe(resolveArrowGeometry('jr', 'up').d)
  })

  it('生成可解锁编辑的标准载体和港铁多地标灯箱，SVG 中仅包含矢量图层', () => {
    const ids = ['sh-db-pole-external', 'sh-db-fire-rescue', 'sh-db-entrance-pos', 'sh-db-passage', 'sh-db-wall-strip', 'sh-db-exit-totem',
      'sh-db-floor-arrow', 'jr-2016-gate-entrance', 'jr-2016-exit-guide', 'mtr-exit-split', 'mtr-accessible-guide']
    for (const id of ids) {
      const doc = instantiateTemplate(templatesById.get(id)!)
      const svg = parseSvg(renderToStaticMarkup(<SignSvgRenderer doc={doc} />))
      expect(svg.querySelector('parsererror, image, foreignObject'), id).toBeNull()
      expect(svg.querySelector('text'), id).not.toBeNull()
      expect(svg.querySelector('path, rect'), id).not.toBeNull()
      expect(doc.nodes.some((node) => node.type === 'text'), id).toBe(true)
      expect(doc.nodes.every((node) => node.type !== 'image'), id).toBe(true)
      expect(deserializeSign(serializeSign(doc))).toEqual(doc)
      detachTemplate(doc)
      expect(doc.nodes.every((node) => !node.locked)).toBe(true)
    }

    const exit = instantiateTemplate(templatesById.get('mtr-exit')!)
    expect(renderToStaticMarkup(<SignSvgRenderer doc={exit} />)).toContain('何文田邨/愛民邨/朗賢峯')
    const split = instantiateTemplate(templatesById.get('mtr-exit-split')!)
    const markup = renderToStaticMarkup(<SignSvgRenderer doc={split} />)
    for (const label of ['何文田邨/愛民邨', '朗賢峯']) expect(markup).toContain(label)
    expect(split.nodes.filter((node) => node.type === 'badge').map((node) => node.label)).toEqual(['A3', 'A4'])
    expect(fontFamily('', 'mtr', 'modern')).toMatch(/^"MTR Song","Noto Serif TC","Songti TC"/)
    expect(mtrLatin).toBe('"Myriad Pro","Helvetica Neue",Helvetica,Arial,sans-serif')
  })
})
