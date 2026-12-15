export type HexCell = { index: number; x: number; y: number }

export type HexGrid = { cells: HexCell[]; width: number; height: number; radius: number }

const ROOT_3 = Math.sqrt(3)

export function perRowFor(count: number): number {
  return Math.max(1, Math.ceil(Math.sqrt(count * 1.2)))
}

export function hexLayout(count: number, perRow: number, radius: number): HexGrid {
  const width = ROOT_3 * radius
  const rowStep = radius * 1.5
  const cells: HexCell[] = []
  for (let index = 0; index < count; index += 1) {
    const row = Math.floor(index / perRow)
    const column = index % perRow
    cells.push({
      index,
      x: width / 2 + column * width + (row % 2 === 1 ? width / 2 : 0),
      y: radius + row * rowStep,
    })
  }
  const rows = Math.ceil(count / perRow)
  return {
    cells,
    radius,
    width: count === 0 ? 0 : perRow * width + (rows > 1 ? width / 2 : 0),
    height: count === 0 ? 0 : radius * 2 + (rows - 1) * rowStep,
  }
}

export function hexPoints(x: number, y: number, radius: number): string {
  return Array.from({ length: 6 }, (_, corner) => {
    const angle = (Math.PI / 180) * (60 * corner - 30)
    return `${(x + radius * Math.cos(angle)).toFixed(2)},${(y + radius * Math.sin(angle)).toFixed(2)}`
  }).join(' ')
}
