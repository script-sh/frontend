import { describe, expect, it } from 'vitest'
import type { RunResponse, RunStatusValue } from '../api/types'
import { stopsByStep } from './run-stats'

function run(status: RunStatusValue, reportedAt: Date, step = 1): RunResponse {
  return {
    id: Math.floor(Math.random() * 1e9),
    version_id: 'v',
    version_number: 1,
    status,
    step,
    total: 3,
    exit_code: status === 'failed' ? 1 : 0,
    seconds: 5,
    os: null,
    client_ip: null,
    reported_at: reportedAt.toISOString(),
    drifted: [],
    unchecked: [],
  }
}

const NOW = new Date(2026, 10, 2, 9, 0)

describe('stopsByStep', () => {
  it('counts only failed runs, by the step they stopped at, most frequent first', () => {
    expect(
      stopsByStep([
        run('failed', NOW, 2),
        run('failed', NOW, 3),
        run('failed', NOW, 3),
        run('drift', NOW, 1),
        run('ok', NOW, 3),
      ]),
    ).toEqual([
      { step: 3, count: 2 },
      { step: 2, count: 1 },
    ])
  })
})
