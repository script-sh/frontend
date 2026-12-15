import { describe, expect, it } from 'vitest'
import { cellState, deviations, matrixRows } from './matrix'

const machines = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]

describe('a cell against the majority', () => {
  it('is missing when the machine lacks the package, even if the majority is also none', () => {
    expect(cellState(null, '1.0')).toBe('missing')
    expect(cellState(null, null)).toBe('missing')
    expect(cellState('1.0', '1.0')).toBe('majority')
    expect(cellState('1.1', '1.0')).toBe('different')
  })
})

describe('the matrix', () => {
  const rows = matrixRows(machines, [
    { name: 'nginx', majority: '1.24', off_majority: 2, versions: { a: '1.24', b: '1.18' } },
    { name: 'htop', majority: '3', off_majority: 1, versions: { a: '3', b: '3', c: '2' } },
  ])

  it('keeps one cell per machine in the machines order and treats an absent key as missing', () => {
    expect(rows[0]?.cells.map((cell) => [cell.machineId, cell.state])).toEqual([
      ['a', 'majority'],
      ['b', 'different'],
      ['c', 'missing'],
    ])
  })

  it('counts how often each machine is off, and leaves a machine that agrees out', () => {
    const counts = deviations(rows)
    expect(counts.get('b')).toBe(1)
    expect(counts.get('c')).toBe(2)
    expect(counts.has('a')).toBe(false)
  })
})
