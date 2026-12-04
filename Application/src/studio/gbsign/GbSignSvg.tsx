import { useMemo, type Ref } from 'react'
import { SignSvgRenderer } from '../../renderer/SignSvgRenderer'
import type { GbSignDoc } from '../types/studio'
import { buildGbSignScene } from './gbLayout'

export function GbSignSvg({
  doc, dimensions = doc.dimensions, svgRef,
}: { doc: GbSignDoc; dimensions?: boolean; svgRef?: Ref<SVGSVGElement> }) {
  const scene = useMemo(() => buildGbSignScene(doc, dimensions), [doc, dimensions])
  return <SignSvgRenderer doc={scene} svgRef={svgRef} />
}
