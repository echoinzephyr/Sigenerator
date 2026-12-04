export function JrStationCode({ x, y, size, prefix, number, color, threeLetter }: {
  x: number
  y: number
  /** Width of the badge. The black header extends the aspect ratio to 1:1.24. */
  size: number
  prefix: string
  number: string
  color: string
  threeLetter?: string
}) {
  const header = threeLetter?.trim()
  const inset = header ? 8 : 0
  const top = header ? 32 : 0
  const box = 100 - inset * 2
  const lineWidth = box * 0.105
  return <g transform={`translate(${x} ${y}) scale(${size / 100})`} fontFamily="Arial, sans-serif"
    fontWeight={700} textAnchor="middle" data-jr-station-code="">
    {header && <>
      <rect width={100} height={124} rx={15} fill="#1a1818" />
      <text x={50} y={25} fill="#ffffff" fontSize={Math.min(26, 80 / (header.length * 0.68))}>{header}</text>
    </>}
    <rect x={inset + lineWidth / 2} y={top + lineWidth / 2} width={box - lineWidth} height={box - lineWidth}
      rx={8} stroke={color} strokeWidth={lineWidth} fill="#ffffff" />
    <text x={50} y={top + box * 0.43} fill="#1a1818" fontSize={Math.min(box * 0.32, box * 1.12 / Math.max(2, prefix.length))}>{prefix}</text>
    <text x={50} y={top + box * 0.83} fill="#1a1818" fontSize={Math.min(box * 0.46, box * 1.15 / Math.max(2, number.length))}>{number}</text>
  </g>
}
