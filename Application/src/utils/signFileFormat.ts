import { studioV3Schema, type StudioDocument } from '../studio/types/studio'
import { canvasSize, createDocument, documentSchema, nodeBase, resolutionSchema, type BoardStyle, type SceneNode, type SignDocument } from '../types/document'
import { parseColor, parseMcText } from './mcTextParser'

const oldTextures: Record<string, BoardStyle['texture']> = {
  woodPlanks: 'pale_planks', stoneBricks: 'pale_stone_bricks',
  concrete: 'pale_stone', metalPanel: 'pale_cobblestone',
}

const stringValue = (value: unknown, fallback = '') => typeof value === 'string' ? value : fallback
const numberValue = (value: unknown, fallback: number) => typeof value === 'number' && Number.isFinite(value) ? value : fallback
const boundedInteger = (value: unknown, fallback: number, max: number) =>
  Math.min(max, Math.max(1, Math.round(numberValue(value, fallback))))

export function deserializeSign(content: string): SignDocument {
  const data: unknown = JSON.parse(content.replace(/^\uFEFF/, ''))
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('无效的 .sign 文档。')
  const legacy = data as Record<string, unknown>
  if (legacy.version === 2) return documentSchema.parse(data)
  if (legacy.version !== 1 && legacy.version !== undefined) throw new Error('此 .sign 文件版本暂不支持。')
  if (!Array.isArray(legacy.lines) && legacy.version === undefined) throw new Error('无法识别 .sign 文件格式。')

  const doc = createDocument(stringValue(legacy.name) || '导入的导视牌')
  doc.width = boundedInteger(legacy.width, 512, 16384)
  doc.height = boundedInteger(legacy.height, 512, 16384)
  doc.blocksWidth = boundedInteger(legacy.blocksWidth, 1, 16)
  doc.blocksHeight = boundedInteger(legacy.blocksHeight, 1, 16)
  const resolution = resolutionSchema.safeParse(legacy.pixelsPerBlock)
  doc.pixelsPerBlock = resolution.success ? resolution.data : 128
  doc.canvasMode = legacy.canvasMode === 'minecraft' ? 'minecraft' : 'normal'
  doc.renderTheme = legacy.theme === 'modern' ? 'modern' : 'minecraft'
  doc.boardStyle.color = legacy.backgroundType === 'transparent' ? 'transparent' : parseColor(legacy.background, 'transparent')
  doc.boardStyle.texture = oldTextures[stringValue(legacy.backgroundType)]
  const { width, height } = canvasSize(doc)
  const coordinateScale = doc.canvasMode === 'minecraft' ? doc.pixelsPerBlock : 1

  doc.nodes = (Array.isArray(legacy.lines) ? legacy.lines : []).flatMap((raw): SceneNode[] => {
    if (!raw || typeof raw !== 'object') return []
    const line = raw as Record<string, unknown>
    const content = stringValue(line.content)
    const type = stringValue(line.type)
    const argument = type === 'pattern' ? stringValue(line.patternName, content) : content
    const fontSize = Math.max(1, numberValue(line.size, 6))
    const scaleX = Math.max(0.01, Math.abs(numberValue(line.scaleX, 1)))
    const scaleY = Math.max(0.01, Math.abs(numberValue(line.scaleY, 1)))
    const align = line.alignH === 'left' || line.alignH === 'right' ? line.alignH : 'center'
    const color = parseColor(line.color)
    const outline = line.outlineColor === 'auto' ? 'auto' : parseColor(line.outlineColor, 'transparent')
    let parsed: ReturnType<typeof parseMcText>
    try {
      parsed = parseMcText(['pattern', 'json', 'nbt', 'rect', 'texture'].includes(type) && !argument.startsWith('-')
        ? '-' + type + ' ' + argument : argument)
    } catch {
      parsed = { type: 'text', content }
    }

    const nodeWidth = (parsed.type === 'shape' ? parsed.width : parsed.type === 'text' ? Math.max(fontSize, parsed.content.length * fontSize) : fontSize * 8) * scaleX
    const nodeHeight = (parsed.type === 'shape' ? parsed.height : parsed.type === 'text' ? fontSize * 1.3 : fontSize * 8) * scaleY
    const anchorX = align === 'left' ? 0 : align === 'right' ? width : width / 2
    const anchorY = line.alignV === 'top' ? 0 : line.alignV === 'bottom' ? height : height / 2
    const base = {
      ...nodeBase(content || '旧版图层', {
        x: anchorX - (align === 'left' ? 0 : align === 'right' ? nodeWidth : nodeWidth / 2) + numberValue(line.offsetX, 0) * coordinateScale,
        y: anchorY - (anchorY === 0 ? 0 : anchorY === height ? nodeHeight : nodeHeight / 2) + numberValue(line.offsetY, 0) * coordinateScale,
        width: nodeWidth, height: nodeHeight,
      }),
      rotation: numberValue(line.rotationZ, 0), visible: line.visible !== false,
    }
    switch (parsed.type) {
      case 'text': return [{ ...base, ...parsed, color, outline, font: '', fontSize: fontSize * scaleY, align,
        bold: line.bold === true, italic: line.italic === true, underline: line.underline === true,
        strikethrough: line.strikethrough === true, shadow: line.shadow === true }]
      case 'shape': return [{ ...parsed, ...base, color, kind: 'rect' }]
      case 'mc-pattern': return [{ ...base, ...parsed, color, outline }]
      case 'image': return [{ ...base, ...parsed }]
    }
  })
  return documentSchema.parse(doc)
}

export function serializeSign(document: SignDocument) {
  return JSON.stringify(documentSchema.parse(document), null, 2) + '\n'
}

export function deserializeStudioDoc(content: string): StudioDocument {
  const data: unknown = JSON.parse(content.replace(/^\uFEFF/, ''))
  if (data && typeof data === 'object' && !Array.isArray(data) && (data as Record<string, unknown>).version === 3) {
    return studioV3Schema.parse(data) as unknown as StudioDocument
  }
  return deserializeSign(content)
}

export function serializeStudioDoc(document: StudioDocument) {
  if (document.version === 3) {
    studioV3Schema.parse(document)
    return JSON.stringify(document, null, 2) + '\n'
  }
  return serializeSign(document)
}
