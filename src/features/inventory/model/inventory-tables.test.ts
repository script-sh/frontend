import { describe, expect, it } from 'vitest'
import type { InventorySections } from '../api/inventory'
import { filterRows, packageRows } from './inventory-tables'

const labels = { manual: 'manual', automatic: 'auto', security: 'security', none: '-' }

describe('packageRows', () => {
  it('marks only the packages that have an update, and a security one says so', () => {
    const sections: InventorySections = {
      packages: {
        packages: {
          openssl: { version: '3.0.1', source: '', size_kb: 2048, section: '' },
          bash: { version: '5.2', source: '', size_kb: 1024, section: '' },
        },
        upgradable: [{ name: 'openssl', current: '3.0.1', candidate: '3.0.2', security: true }],
        autoremovable: [],
        residual_configs: [],
        manual: ['bash'],
        truncated: false,
      },
    }

    expect(packageRows(sections, labels)).toEqual([
      ['bash', '5.2', 'manual', 1, '-'],
      ['openssl', '3.0.1', 'auto', 2, '3.0.2 (security)'],
    ])
  })
})

describe('filterRows', () => {
  it('matches any cell, ignoring case and surrounding spaces, and keeps all rows for a blank box', () => {
    const rows = [
      ['requests', '2.31.0', '/opt/app/.venv'],
      ['flask', '3.0', '/srv/web'],
    ]

    expect(filterRows(rows, '  VENV ')).toEqual([rows[0]])
    expect(filterRows(rows, '   ')).toBe(rows)
  })
})
