import { createDocument, type SignDocument, type TemplateParams } from '../types/document'
import { gb5768Templates } from './gb5768Templates'
import { jrColors, mtrColors, shanghaiColors, type Template, type TemplateField } from './helpers'
import { jrTemplates, minecraftTemplates, mtrTemplates, shanghaiTemplates } from './transitTemplates'

export { jrColors, mtrColors, shanghaiColors, type Template, type TemplateField }

export const templates: Template[] = [
  ...gb5768Templates,
  ...shanghaiTemplates,
  ...mtrTemplates,
  ...jrTemplates,
  ...minecraftTemplates,
]

export const templatesById = new Map(templates.map((template) => [template.id, template]))

function layout(template: Template, params: TemplateParams) {
  const values = Object.fromEntries(template.fields.map(({ key, value }) => [key, String(params[key] ?? value)]))
  const boardStyle = { ...template.board }
  if (template.id === 'mtr-mosaic') {
    boardStyle.color = mtrColors[values.line] ?? template.board.color
    boardStyle.mosaic = values.mosaic === 'true'
  }
  const nodes = template.layout(values).map((node) => ({ ...node, locked: true }))
  return { nodes, boardStyle }
}

export function instantiateTemplate(template: Template, forPreview = false): SignDocument {
  const params = Object.fromEntries(template.fields.map(({ key, value }) => [key, value]))
  const doc = createDocument(template.name, template.standard)
  const blocksWidth = template.standard === 'minecraft' ? Math.max(1, Math.round(template.size[0] / 128)) : doc.blocksWidth
  const blocksHeight = template.standard === 'minecraft' ? Math.max(1, Math.round(template.size[1] / 128)) : doc.blocksHeight
  return {
    ...doc,
    id: forPreview ? 'preview-' + template.id : doc.id,
    width: template.size[0],
    height: template.size[1],
    blocksWidth,
    blocksHeight,
    ...layout(template, params),
    templateBinding: { templateId: template.id, params, lockedLayout: true },
  }
}

export function setTemplateParameter(doc: SignDocument, key: string, value: string | boolean) {
  const binding = doc.templateBinding
  const template = binding?.lockedLayout ? templatesById.get(binding.templateId) : undefined
  if (!binding || !template?.fields.some((field) => field.key === key) || binding.params[key] === value) return
  const oldGeneratedIds = new Set(layout(template, binding.params).nodes.map(({ id }) => id))
  const overlay = doc.nodes.filter(({ id }) => !oldGeneratedIds.has(id))
  binding.params[key] = value
  const updated = layout(template, binding.params)
  doc.nodes = [...updated.nodes.map((node) => ({ ...node, x: node.x + (binding.offsetX ?? 0), y: node.y + (binding.offsetY ?? 0) })), ...overlay]
  if (template.id === 'mtr-mosaic') {
    doc.boardStyle.color = updated.boardStyle.color
    doc.boardStyle.mosaic = updated.boardStyle.mosaic
  }
}

export function detachTemplate(doc: SignDocument) {
  const binding = doc.templateBinding
  if (!binding) return
  const template = templatesById.get(binding.templateId)
  const generated = new Set(template ? layout(template, binding.params).nodes.map((node) => node.id) : [])
  delete doc.templateBinding
  for (const node of doc.nodes) if (generated.has(node.id)) node.locked = false
}
