import { shLineBoxRatio } from '../../standards/helpers'
import {
  boardSizePresets, jrTrainTypes, uid,
  type BlockKind, type BoardSizePreset, type GroupAlign, type MainSignBlock, type MainSignFace, type MainSignGroup, type TransitSystem,
} from '../types/studio'

export interface PlacedBlock {
  block: MainSignBlock
  groupId: string
  groupIndex: number
  itemIndex: number
  flatIndex: number
  x: number
  y: number
  width: number
  height: number
}

export interface PlacedDivider {
  /** Boundary sits right after flatIndex (between flatIndex and flatIndex + 1) */
  afterFlatIndex: number
  merged: boolean
  x: number
  y: number
}

export interface PlacedGroup {
  group: MainSignGroup
  x: number
  y: number
  width: number
  height: number
}

export interface FaceLayout {
  width: number
  height: number
  topRibbonH: number
  contentY: number
  contentH: number
  groups: PlacedGroup[]
  blocks: PlacedBlock[]
  dividers: PlacedDivider[]
}

export function textWidthEstimate(text: string, fontSize: number) {
  let units = 0
  for (const ch of Array.from(text)) {
    units += (ch.codePointAt(0) ?? 0) > 0x2ff ? 1.02 : 0.58
  }
  return Math.max(fontSize * 1.4, units * fontSize)
}

export function shLineBadgeMetrics(kind: Extract<BlockKind, { type: 'line-badge' }>, a: number) {
  const parts = kind.code.trim().split(/[,，\s]+/).filter(Boolean)
  const numbers = parts.every((number) => /^\d{1,2}$/.test(number)) ? parts : []
  const boxesWidth = numbers.reduce((w, number) => w + a * shLineBoxRatio(number), 0) + a * 0.15 * Math.max(0, numbers.length - 1)
  const cn = numbers.length ? '号线' : kind.cn || kind.code
  const en = numbers.length > 1 ? 'Line ' + numbers.join(',') : kind.en || (numbers.length ? 'Line ' + numbers[0] : '')
  const labelX = boxesWidth + a * 0.2
  return { numbers, cn, en, labelX, width: labelX + Math.max(textWidthEstimate(cn, a * 0.57), textWidthEstimate(en, a * 0.23)) }
}

export function shExitMetrics(code: string, a: number) {
  // Width of an Arial digit, comma or hyphen, expressed in ems.
  const units = Array.from(code).reduce((w, char) =>
    w + (char === ',' || char === ' ' ? 0.278 : char === '-' ? 0.333 : 0.58), 0)
  const labelX = a * (units * 1.32 + 0.2)
  return { labelX, width: labelX + a * 1.21 }
}

export function transferWalkLabel({ minutes, distance }: Extract<BlockKind, { type: 'transfer-walk' }>, system: TransitSystem) {
  const time = system === 'jr' ? `徒歩約 ${minutes} 分` : system === 'mtr' ? `約 ${minutes} 分鐘` : `约 ${minutes} 分钟`
  return [minutes.trim() && time, distance.trim() && `${distance} m`].filter(Boolean).join(' · ')
}

/** Compute natural width for a block given available slot height h */
export function measureBlockWidth(item: MainSignBlock, h: number): number {
  const k = item.kind
  switch (k.type) {
    case 'arrow':
      return Math.round(h * 0.88)
    case 'facility':
      return Math.round(h * 0.88)
    case 'exit-badge': {
      if (k.style === 'sh-db-exit') return Math.ceil(shExitMetrics(k.code, h * 0.82).width)
      if (k.style === 'bj-long') return Math.round(h * 1.65)
      if (k.style === 'jr-yellow') return Math.round(Math.max(h * 1.1, textWidthEstimate(k.code, h * 0.42) + h * 0.45))
      return Math.round(h * (k.code.length > 2 ? 1.15 : 0.92))
    }
    case 'line-badge': {
      if (k.variant === 'sh-db-line') return Math.ceil(shLineBadgeMetrics(k, h * 0.82).width)
      if (k.variant === 'sh-square') return Math.round(h * (k.code.length > 2 ? 1.45 : 0.92))
      if (k.variant === 'jr-code') return Math.round(h * 0.86)
      if (k.variant === 'mtr-pill') {
        const wCn = textWidthEstimate(k.cn || k.code, h * 0.36)
        const wEn = textWidthEstimate(k.en || '', h * 0.22)
        return Math.round(Math.max(h * 1.35, Math.max(wCn, wEn) + h * 0.48))
      }
      if (k.variant === 'bj-ribbon') {
        const wCn = textWidthEstimate(k.cn || k.code, h * 0.36)
        return Math.round(Math.max(h * 1.45, wCn + h * 0.55))
      }
      // bj-classic
      const wCn = textWidthEstimate(k.cn || k.code, h * 0.34)
      const wEn = textWidthEstimate(k.en || '', h * 0.2)
      return Math.round(Math.max(h * 1.3, Math.max(wCn, wEn) + h * 0.42))
    }
    case 'text': {
      const cnSize = k.layout === '2cn-2en' ? h * 0.28 : k.layout === 'ruby' ? h * 0.42 : h * 0.46
      const enSize = k.layout === '2cn-2en' ? h * 0.17 : h * 0.23
      const w1 = textWidthEstimate(k.cn, cnSize)
      const w2 = k.cn2 ? textWidthEstimate(k.cn2, cnSize) : 0
      const w3 = k.en ? textWidthEstimate(k.en, enSize) : 0
      const w4 = k.en2 ? textWidthEstimate(k.en2, enSize) : 0
      const wRuby = k.ruby ? textWidthEstimate(k.ruby, h * 0.16) : 0
      return Math.round(Math.max(h * 0.9, w1, w2, w3, w4, wRuby) + h * 0.22)
    }
    case 'divider':
      if (k.style === 'line') return Math.round(h * 0.22)
      if (k.style === 'spacer-sm') return Math.round(h * 0.35)
      if (k.style === 'spacer-md') return Math.round(h * 0.7)
      return Math.round(h * 1.2)
    case 'ribbon-tag': {
      const w = Math.max(textWidthEstimate(k.label, h * 0.36), textWidthEstimate(k.en, h * 0.2))
      return Math.round(Math.max(h * 1.3, w + h * 0.48))
    }
    case 'mtr-platform-circle':
      return Math.round(h * 0.94)
    case 'jr-train-type': {
      const english = k.en ?? jrTrainTypes[k.service]?.en ?? ''
      return Math.round(Math.max(textWidthEstimate(k.service, h * 0.30), textWidthEstimate(english, h * 0.15)) + h * 0.46)
    }
    case 'transfer-walk':
      return Math.round(textWidthEstimate(transferWalkLabel(k, 'jr'), h * 0.23) + h * 0.42)
    case 'vertical-split': {
      const topRatio = k.ratio === 'top-wide' ? 0.6 : k.ratio === 'bottom-wide' ? 0.38 : 0.48
      const botRatio = k.ratio === 'top-wide' ? 0.38 : k.ratio === 'bottom-wide' ? 0.6 : 0.48
      const topH = h * topRatio
      const botH = h * botRatio
      const gap = Math.round(h * 0.08)
      const topW = k.topItems.reduce((sum, child, i) => sum + measureBlockWidth(child, topH) + (i > 0 ? gap : 0), 0)
      const botW = k.bottomItems.reduce((sum, child, i) => sum + measureBlockWidth(child, botH) + (i > 0 ? gap : 0), 0)
      return Math.round(Math.max(h * 1.4, topW, botW))
    }
    case 'scale-wrapper': {
      const scale = k.mode === 'ribbon' ? 0.72 : 0.78
      return Math.round(measureBlockWidth(k.child, h * scale))
    }
    case 'custom-svg':
      return Math.round(h * Math.max(0.4, Math.min(3, k.aspectRatio || 1)))
  }
}

/** Compute exact deterministic horizontal block-group layout */
export function computeFaceLayout(face: MainSignFace, sizePreset: BoardSizePreset): FaceLayout {
  const preset = boardSizePresets[sizePreset]
  const topRibbonH = face.topRibbonColor ? (preset.rows === 2 ? 14 : 10) : 0
  const height = preset.height
  const padY = preset.rows === 2 ? 22 : 18
  const padX = preset.rows === 2 ? 32 : 26
  const contentY = topRibbonH + padY
  const contentH = height - topRibbonH - padY * 2
  const itemGap = Math.round(contentH * 0.14)
  const minGroupGap = Math.round(contentH * 0.36)

  const activeGroups = face.groups.filter((g) => g.items.length > 0)
  const measuredGroups = activeGroups.map((g) => {
    const widths = g.items.map((item) => measureBlockWidth(item, contentH))
    const naturalWidth = widths.reduce((a, b) => a + b, 0) + Math.max(0, widths.length - 1) * itemGap
    return { group: g, widths, naturalWidth }
  })

  const totalNatural = measuredGroups.reduce((sum, mg) => sum + mg.naturalWidth, 0)
    + Math.max(0, measuredGroups.length - 1) * minGroupGap
  const rawWidth = sizePreset === 'auto'
    ? Math.max(480, totalNatural + padX * 2)
    : preset.width
  const availableW = rawWidth - padX * 2
  const scale = totalNatural > availableW && totalNatural > 0 ? availableW / totalNatural : 1
  const scaledItemGap = itemGap * scale

  // Partition horizontal slots across groups so left / center / equidistant / right align works reliably
  const placedGroups: PlacedGroup[] = []
  const placedBlocks: PlacedBlock[] = []
  const dividers: PlacedDivider[] = []

  if (measuredGroups.length > 0) {
    const totalScaledContent = measuredGroups.reduce((sum, mg) => sum + mg.naturalWidth * scale, 0)
    const extraSpace = Math.max(0, availableW - totalScaledContent)
    let cursorX = padX
    let flatIndex = 0

    // If single group, align it directly within the full board width
    if (measuredGroups.length === 1) {
      const mg = measuredGroups[0]
      const gw = mg.naturalWidth * scale
      if (mg.group.align === 'center') cursorX = padX + extraSpace / 2
      else if (mg.group.align === 'right') cursorX = padX + extraSpace
      else cursorX = padX

      const innerGap = mg.group.align === 'equidistant' && mg.group.items.length > 1
        ? (availableW - mg.widths.reduce((s, w) => s + w * scale, 0)) / (mg.group.items.length - 1)
        : scaledItemGap
      const groupW = mg.group.align === 'equidistant' && mg.group.items.length > 1 ? availableW : gw
      const groupStartX = mg.group.align === 'equidistant' ? padX : cursorX

      placedGroups.push({ group: mg.group, x: groupStartX, y: contentY, width: groupW, height: contentH })
      let bx = groupStartX
      mg.group.items.forEach((item, itemIdx) => {
        const bw = mg.widths[itemIdx] * scale
        placedBlocks.push({ block: item, groupId: mg.group.id, groupIndex: 0, itemIndex: itemIdx, flatIndex, x: bx, y: contentY, width: bw, height: contentH })
        if (itemIdx < mg.group.items.length - 1) {
          dividers.push({ afterFlatIndex: flatIndex, merged: true, x: bx + bw + innerGap / 2, y: contentY + contentH / 2 })
        }
        bx += bw + innerGap
        flatIndex++
      })
    } else {
      // Multiple groups: distribute extra space evenly between groups (like flex justify-between),
      // while respecting individual group align inside its allocated band
      const slotGap = extraSpace / Math.max(1, measuredGroups.length - 1)
      measuredGroups.forEach((mg, gIdx) => {
        const gw = mg.naturalWidth * scale
        let gx = cursorX
        if (gIdx === measuredGroups.length - 1 && mg.group.align === 'right') {
          gx = padX + availableW - gw
        }
        placedGroups.push({ group: mg.group, x: gx, y: contentY, width: gw, height: contentH })
        let bx = gx
        mg.group.items.forEach((item, itemIdx) => {
          const bw = mg.widths[itemIdx] * scale
          placedBlocks.push({ block: item, groupId: mg.group.id, groupIndex: gIdx, itemIndex: itemIdx, flatIndex, x: bx, y: contentY, width: bw, height: contentH })
          if (itemIdx < mg.group.items.length - 1) {
            dividers.push({ afterFlatIndex: flatIndex, merged: true, x: bx + bw + scaledItemGap / 2, y: contentY + contentH / 2 })
          } else if (gIdx < measuredGroups.length - 1) {
            const nextX = gx + gw + slotGap
            dividers.push({ afterFlatIndex: flatIndex, merged: false, x: (gx + gw + nextX) / 2, y: contentY + contentH / 2 })
          }
          bx += bw + scaledItemGap
          flatIndex++
        })
        cursorX = gx + gw + slotGap
      })
    }
  }

  return { width: rawWidth, height, topRibbonH, contentY, contentH, groups: placedGroups, blocks: placedBlocks, dividers }
}

// ══════════════ Pure Group & Item Mutations (Central Go +/- Divider Engine) ══════════════

/** Toggle +/- divider after flatIndex: merge two adjacent groups or split one group into two */
export function toggleDividerBetween(groups: MainSignGroup[], afterFlatIndex: number): MainSignGroup[] {
  const clean = groups.filter((g) => g.items.length > 0).map((g) => ({ ...g, items: [...g.items] }))
  let count = 0
  for (let gIdx = 0; gIdx < clean.length; gIdx++) {
    const g = clean[gIdx]
    const localIdx = afterFlatIndex - count
    if (localIdx >= 0 && localIdx < g.items.length) {
      if (localIdx < g.items.length - 1) {
        // Currently merged inside same group -> SPLIT into two groups
        const left = g.items.slice(0, localIdx + 1)
        const right = g.items.slice(localIdx + 1)
        clean.splice(gIdx, 1, { ...g, items: left }, { id: uid(), align: g.align, items: right })
        return clean
      }
      if (gIdx < clean.length - 1) {
        // Currently split at group boundary -> MERGE with next group
        const next = clean[gIdx + 1]
        clean.splice(gIdx, 2, { ...g, items: [...g.items, ...next.items] })
        return clean
      }
    }
    count += g.items.length
  }
  return clean
}

export function appendBlockToFace(face: MainSignFace, item: MainSignBlock) {
  if (face.groups.length === 0) {
    face.groups.push({ id: uid(), align: 'left', items: [item] })
  } else {
    face.groups[face.groups.length - 1].items.push(item)
  }
}

/** Insert a block at a flat index (0..totalBlocks) across groups */
export function insertBlockAtFlatIndex(face: MainSignFace, item: MainSignBlock, flatIndex: number) {
  if (face.groups.length === 0) {
    face.groups.push({ id: uid(), align: 'left', items: [item] })
    return
  }
  let count = 0
  for (const g of face.groups) {
    if (flatIndex <= count + g.items.length) {
      const local = Math.max(0, flatIndex - count)
      g.items.splice(local, 0, item)
      return
    }
    count += g.items.length
  }
  face.groups[face.groups.length - 1].items.push(item)
}

/** Move an existing block to a target flat index across groups (drag-to-reorder) */
export function moveBlockToFlatIndex(face: MainSignFace, blockId: string, targetFlatIndex: number) {
  let sourceFlat = -1
  let removed: MainSignBlock | undefined
  let cursor = 0
  for (const g of face.groups) {
    const idx = g.items.findIndex((b) => b.id === blockId)
    if (idx !== -1) {
      sourceFlat = cursor + idx
      removed = g.items.splice(idx, 1)[0]
      break
    }
    cursor += g.items.length
  }
  if (!removed) return
  face.groups = face.groups.filter((g) => g.items.length > 0)
  const adjusted = targetFlatIndex > sourceFlat ? targetFlatIndex - 1 : targetFlatIndex
  insertBlockAtFlatIndex(face, removed, Math.max(0, adjusted))
}

export function moveBlockInFace(face: MainSignFace, blockId: string, delta: -1 | 1) {
  for (let gIdx = 0; gIdx < face.groups.length; gIdx++) {
    const items = face.groups[gIdx].items
    const i = items.findIndex((b) => b.id === blockId)
    if (i === -1) continue
    const target = i + delta
    if (target >= 0 && target < items.length) {
      const [moved] = items.splice(i, 1)
      items.splice(target, 0, moved)
    } else if (delta === -1 && gIdx > 0) {
      const [moved] = items.splice(i, 1)
      face.groups[gIdx - 1].items.push(moved)
    } else if (delta === 1 && gIdx < face.groups.length - 1) {
      const [moved] = items.splice(i, 1)
      face.groups[gIdx + 1].items.unshift(moved)
    }
    face.groups = face.groups.filter((g) => g.items.length > 0)
    return
  }
}

export function cloneBlockInFace(face: MainSignFace, blockId: string): string | undefined {
  for (const g of face.groups) {
    const i = g.items.findIndex((b) => b.id === blockId)
    if (i === -1) continue
    const copy: MainSignBlock = { ...structuredClone(g.items[i]), id: uid() }
    g.items.splice(i + 1, 0, copy)
    return copy.id
  }
}

export function deleteBlockInFace(face: MainSignFace, blockId: string) {
  for (const g of face.groups) {
    const i = g.items.findIndex((b) => b.id === blockId)
    if (i !== -1) {
      g.items.splice(i, 1)
      break
    }
  }
  face.groups = face.groups.filter((g) => g.items.length > 0)
}

export function moveGroupInFace(face: MainSignFace, groupId: string, delta: -1 | 1) {
  const i = face.groups.findIndex((g) => g.id === groupId)
  const target = i + delta
  if (i === -1 || target < 0 || target >= face.groups.length) return
  const [moved] = face.groups.splice(i, 1)
  face.groups.splice(target, 0, moved)
}

export function cloneGroupInFace(face: MainSignFace, groupId: string) {
  const i = face.groups.findIndex((g) => g.id === groupId)
  if (i === -1) return
  const copy: MainSignGroup = {
    id: uid(),
    align: face.groups[i].align,
    items: face.groups[i].items.map((item) => ({ ...structuredClone(item), id: uid() })),
  }
  face.groups.splice(i + 1, 0, copy)
}

export function deleteGroupInFace(face: MainSignFace, groupId: string) {
  face.groups = face.groups.filter((g) => g.id !== groupId)
}

export function setGroupAlignInFace(face: MainSignFace, groupId: string, align: GroupAlign) {
  const target = face.groups.find((g) => g.id === groupId)
  if (target) target.align = align
}
