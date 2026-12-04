import type { ReactNode } from 'react'
import { getPictogramTier, type Pictogram } from '../../assets/pictograms'

export function PictogramGroups({ icons, query, gridClass, renderTile }: {
  icons: Pictogram[]
  query: string
  gridClass: string
  renderTile: (icon: Pictogram) => ReactNode
}) {
  const official = icons.filter((icon) => getPictogramTier(icon) !== 'extended')
  const extended = icons.filter((icon) => getPictogramTier(icon) === 'extended')
  return <>
    {official.length > 0 && <details className="pictogram-group" open>
      <summary>规范标准图形符号 <small>{official.length}</small></summary>
      <div className={gridClass}>{official.map(renderTile)}</div>
    </details>}
    {extended.length > 0 && <details className="pictogram-group" key={query.trim()} open={Boolean(query.trim())}>
      <summary>扩展补充图标（非规范） <small>{extended.length}</small></summary>
      <div className={gridClass}>{extended.map(renderTile)}</div>
    </details>}
  </>
}
