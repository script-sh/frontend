import type { ConsistencyRow } from '../api/consistency'

export type CellState = 'majority' | 'different' | 'missing'

export type MatrixCell = { machineId: string; version: string | null; state: CellState }

export type MatrixRow = { name: string; majority: string | null; cells: MatrixCell[] }

export function cellState(version: string | null, majority: string | null): CellState {
  if (version === null) return 'missing'
  return version === majority ? 'majority' : 'different'
}

export function matrixRows(
  machines: readonly { id: string }[],
  rows: readonly ConsistencyRow[],
): MatrixRow[] {
  return rows.map((row) => ({
    name: row.name,
    majority: row.majority,
    cells: machines.map((machine) => {
      const version = row.versions[machine.id] ?? null
      return { machineId: machine.id, version, state: cellState(version, row.majority) }
    }),
  }))
}

export function deviations(rows: readonly MatrixRow[]): Map<string, number> {
  const found = new Map<string, number>()
  for (const row of rows) {
    for (const cell of row.cells) {
      if (cell.state !== 'majority') found.set(cell.machineId, (found.get(cell.machineId) ?? 0) + 1)
    }
  }
  return found
}
