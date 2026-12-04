import { directionLabels, resolveArrowGeometry } from '../../standards/arrows'
import type { Direction, StandardId } from '../../types/document'

const gridDirections: (Direction | null)[] = [
  'up-left', 'up', 'up-right',
  'left', null, 'right',
  'down-left', 'down', 'down-right',
]

const extraDirections: Direction[] = [
  'left-right', 'up-down', 'turn-left', 'turn-right',
  'u-turn', 'split', 'merge', 'roundabout',
]

interface DirectionPickerProps {
  label?: string
  value: Direction
  style?: StandardId
  onChange: (direction: Direction) => void
}

function MiniArrow({ direction, style }: { direction: Direction; style: StandardId }) {
  const { d, rotate } = resolveArrowGeometry(style, direction)
  return <svg viewBox="0 0 100 100" width="13" height="13" aria-hidden="true">
    <path fill="currentColor" transform={rotate === undefined ? undefined : `rotate(${rotate} 50 50)`} d={d} />
  </svg>
}

export function DirectionPicker({ label = '方向', value, style = 'shanghai-metro', onChange }: DirectionPickerProps) {
  return <div className="field">
    <span>{label} · <strong style={{ color: 'var(--ink)', fontWeight: 500 }}>{directionLabels[value]}</strong></span>
    <div className="dir-grid">
      {gridDirections.map((dir, idx) => dir ? (
        <button type="button" key={dir} title={directionLabels[dir]} aria-label={directionLabels[dir]}
          className={'dir-btn ' + (value === dir ? 'active' : '')}
          onClick={() => onChange(dir)}>
          <MiniArrow direction={dir} style={style} />
        </button>
      ) : (
        <div key={idx} className="dir-btn" style={{ opacity: 0.25, pointerEvents: 'none' }}>•</div>
      ))}
    </div>
    <div className="dir-extra">
      {extraDirections.map((dir) => (
        <button type="button" key={dir} title={directionLabels[dir]} aria-label={directionLabels[dir]}
          className={'dir-btn ' + (value === dir ? 'active' : '')}
          onClick={() => onChange(dir)}>
          <MiniArrow direction={dir} style={style} />
        </button>
      ))}
    </div>
  </div>
}
