import { ChevronDown, Search } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { SystemFontInfo } from '../../assets/fonts'

interface FontPickerProps {
  value: string
  fonts: SystemFontInfo[]
  onChange: (value: string) => void
}

const recommended = [
  { family: '', label: '标准默认字体栈', tag: '自动' },
  { family: 'Sign Generation Pixel', label: 'Sign Generation Pixel (内置像素)', tag: '像素' },
  { family: 'Noto Sans SC', label: 'Noto Sans SC / 思源黑体', tag: '国标/轨交' },
  { family: 'Microsoft YaHei', label: '微软雅黑', tag: '中文' },
  { family: 'MTR Song', label: 'MTR Song (港铁宋)', tag: '港铁' },
  { family: 'Myriad Pro', label: 'Myriad Pro', tag: '港铁英文' },
  { family: 'BIZ UDPGothic', label: 'BIZ UDPGothic', tag: 'JR 日文' },
  { family: 'Inter', label: 'Inter', tag: '无衬线' },
  { family: 'JetBrains Mono', label: 'JetBrains Mono', tag: '等宽' },
]

export function FontPicker({ value, fonts, onChange }: FontPickerProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<'all' | 'chinese' | 'mono'>('all')
  const root = useRef<HTMLDivElement>(null)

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

  const filteredSystem = useMemo(() => {
    const q = query.trim().toLowerCase()
    return fonts.filter((font) => {
      if (filter === 'chinese' && !font.chinese) return false
      if (filter === 'mono' && !font.monospace) return false
      return !q || font.family.toLowerCase().includes(q)
    }).slice(0, 80)
  }, [fonts, query, filter])

  const filteredRec = useMemo(() => {
    const q = query.trim().toLowerCase()
    return recommended.filter((item) => !q || (item.family + ' ' + item.label + ' ' + item.tag).toLowerCase().includes(q))
  }, [query])

  return <div className="field" ref={root}>
    <span>字体</span>
    <button type="button" className="picker-trigger" aria-expanded={open} onClick={() => setOpen((prev) => !prev)}>
      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontFamily: value || undefined }}>
        {value || '标准默认字体栈'}
      </span>
      <ChevronDown size={13} className="muted" />
    </button>
    {open && <div className="popover-panel" role="dialog" aria-label="选择字体">
      <div className="search-field" style={{ width: '100%', minHeight: 28 }}>
        <Search size={13} />
        <input autoFocus placeholder="搜索本机字体…" value={query} onChange={(event) => setQuery(event.target.value)} />
      </div>
      <div className="popover-tabs">
        <button type="button" className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>全部 ({fonts.length})</button>
        <button type="button" className={filter === 'chinese' ? 'active' : ''} onClick={() => setFilter('chinese')}>中文</button>
        <button type="button" className={filter === 'mono' ? 'active' : ''} onClick={() => setFilter('mono')}>等宽</button>
      </div>
      <div className="font-list">
        {filteredRec.map((item) => (
          <button type="button" key={item.family || 'default'}
            className={'font-item ' + (value === item.family ? 'active' : '')}
            onClick={() => { onChange(item.family); setOpen(false) }}>
            <span style={{ fontFamily: item.family || undefined, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {item.label}
            </span>
            <small>{item.tag}</small>
          </button>
        ))}
        {filteredSystem.map((font) => (
          <button type="button" key={font.family}
            className={'font-item ' + (value === font.family ? 'active' : '')}
            onClick={() => { onChange(font.family); setOpen(false) }}>
            <span style={{ fontFamily: `"${font.family}"`, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {font.family}
            </span>
            <small>{[font.chinese ? '中' : '', font.monospace ? '等宽' : ''].filter(Boolean).join('·')}</small>
          </button>
        ))}
        {!filteredRec.length && !filteredSystem.length && <p className="muted" style={{ margin: '8px 4px', fontSize: 11 }}>无匹配字体</p>}
      </div>
    </div>}
  </div>
}
