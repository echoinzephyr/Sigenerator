import { useEffect, useRef, useState } from 'react'
import { contrastOutline } from '../../renderer/SignSvgRenderer'
import { jrColors, mtrColors, shanghaiColors } from '../../standards/registry'
import { colorSchema } from '../../types/document'

interface Swatch { name: string; value: string; short?: string }

const palettes: Record<string, { label: string; colors: Swatch[] }> = {
  gb: {
    label: '国标',
    colors: [
      { name: '高速绿', value: '#006b44' }, { name: '城市蓝', value: '#005bac' }, { name: '旅游棕', value: '#6b4226' },
      { name: '警告黄', value: '#f5c400' }, { name: '禁令红', value: '#d6000f' }, { name: '国道红', value: '#c8102e' },
      { name: '纯白', value: '#ffffff' }, { name: '标准黑', value: '#171717' }, { name: '灰底', value: '#24272c' },
      { name: '出口黄', value: '#ffd100' }, { name: '海军蓝', value: '#00204a' }, { name: '透明', value: 'transparent', short: '空' },
    ],
  },
  sh: {
    label: '沪铁',
    colors: Object.entries(shanghaiColors).map(([line, value]) => ({ name: line + '号线', value, short: line.slice(0, 2) })),
  },
  mtr: {
    label: '港铁',
    colors: [
      ...Object.entries(mtrColors).map(([line, value]) => ({ name: line, value, short: line.slice(0, 1) })),
      { name: '港铁深蓝', value: '#00204a' }, { name: '出口黄', value: '#ffd100' },
    ],
  },
  jr: {
    label: 'JR',
    colors: [
      ...Object.entries(jrColors).map(([line, value]) => ({ name: line, value, short: line.slice(0, 1) })),
      { name: '出口亮黄', value: '#f7d117' }, { name: '番线黑', value: '#191a1e' }, { name: '站牌白', value: '#ffffff' },
    ],
  },
  mc: {
    label: 'MC',
    colors: [
      { name: 'black', value: '#000000' }, { name: 'dark_blue', value: '#0000aa' }, { name: 'dark_green', value: '#00aa00' },
      { name: 'dark_aqua', value: '#00aaaa' }, { name: 'dark_red', value: '#aa0000' }, { name: 'dark_purple', value: '#aa00aa' },
      { name: 'gold', value: '#ffaa00' }, { name: 'gray', value: '#aaaaaa' }, { name: 'dark_gray', value: '#555555' },
      { name: 'blue', value: '#5555ff' }, { name: 'green', value: '#55ff55' }, { name: 'aqua', value: '#55ffff' },
      { name: 'red', value: '#ff5555' }, { name: 'light_purple', value: '#ff55ff' }, { name: 'yellow', value: '#ffff55' },
      { name: 'white', value: '#ffffff' },
    ],
  },
}

interface ColorPickerProps {
  label: string
  value: string
  allowTransparent?: boolean
  onChange: (value: string) => void
}

export function ColorPickerPopover({ label, value, allowTransparent = false, onChange }: ColorPickerProps) {
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<keyof typeof palettes>('gb')
  const [draft, setDraft] = useState(value)
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => setDraft(value), [value])
  useEffect(() => {
    if (!open) return
    const handlePointer = (event: MouseEvent) => {
      if (root.current && !root.current.contains(event.target as Node)) setOpen(false)
    }
    const handleKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false) }
    window.addEventListener('mousedown', handlePointer)
    window.addEventListener('keydown', handleKey)
    return () => {
      window.removeEventListener('mousedown', handlePointer)
      window.removeEventListener('keydown', handleKey)
    }
  }, [open])

  const validHex = /^#[a-f\d]{6}/i.test(value) ? value.slice(0, 7) : '#ffffff'
  const commitHex = () => {
    const trimmed = draft.trim()
    if (trimmed === 'transparent' && allowTransparent) { onChange('transparent'); return }
    if (colorSchema.safeParse(trimmed).success) onChange(trimmed)
    else setDraft(value)
  }

  return <div className="field" ref={root}>
    <span>{label}</span>
    <button type="button" className="color-trigger" aria-expanded={open} onClick={() => setOpen((prev) => !prev)}>
      <span className="color-swatch-box">
        <i style={{ background: value === 'transparent' ? 'transparent' : value }} />
      </span>
      <span className="mono">{value}</span>
    </button>
    {open && <div className="popover-panel" role="dialog" aria-label={label + '色板'}>
      <div className="popover-tabs">
        {Object.entries(palettes).map(([id, group]) => (
          <button type="button" key={id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}>
            {group.label}
          </button>
        ))}
      </div>
      <div className="swatch-grid">
        {palettes[tab].colors
          .filter((item) => allowTransparent || item.value !== 'transparent')
          .map((item) => {
            const active = item.value.toLowerCase() === value.toLowerCase()
            const textColor = item.value === 'transparent' ? '#9a9eaa' : contrastOutline(item.value)
            return <button type="button" key={item.name + item.value} title={`${item.name} (${item.value})`}
              className={'swatch-btn ' + (active ? 'active' : '')}
              style={{ background: item.value === 'transparent' ? 'transparent' : item.value, color: textColor }}
              onClick={() => { onChange(item.value); setDraft(item.value) }}>
              {item.short ?? ''}
            </button>
          })}
      </div>
      <div className="color-hex-row">
        <input aria-label={label + '取色'} type="color" value={validHex}
          onChange={(event) => { onChange(event.target.value); setDraft(event.target.value) }} />
        <input aria-label={label + '色值'} type="text" value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commitHex}
          onKeyDown={(event) => { if (event.key === 'Enter') { commitHex(); setOpen(false) } }} />
      </div>
    </div>}
  </div>
}
