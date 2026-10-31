import { describe, expect, it } from 'vitest'
import { runSummary } from './run-summary'

describe('runSummary', () => {
  it('names the steps a check found, in the order they run', () => {
    const summary = runSummary({
      status: 'drift',
      step: 5,
      total: 5,
      exit_code: 3,
      drifted: [2, 5],
    })

    expect(summary).toEqual({
      tone: 'attention',
      key: 'drift',
      values: { count: 2, steps: '2, 5' },
    })
  })

  it('does not call a check with exit 3 a failure, nor a clean one a run', () => {
    expect(runSummary({ status: 'drift', step: 1, total: 1, exit_code: 3, drifted: [1] }).key).toBe(
      'drift',
    )
    expect(
      runSummary({ status: 'clean', step: 1, total: 1, exit_code: 0, unchecked: [1] }),
    ).toEqual({
      tone: 'success',
      key: 'clean',
      values: { unchecked: 1 },
    })
  })
})
