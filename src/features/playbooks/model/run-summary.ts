import type { RunStatusValue } from '../api/types'

export type RunOutcome = {
  status: RunStatusValue
  step: number
  total: number
  exit_code: number
  drifted?: readonly number[] | undefined
  unchecked?: readonly number[] | undefined
}

export type RunSummary = {
  tone: 'success' | 'attention'
  key: RunStatusValue
  values: Record<string, string | number>
}

export function runSummary(run: RunOutcome): RunSummary {
  const drifted = run.drifted ?? []
  const unchecked = run.unchecked ?? []
  switch (run.status) {
    case 'ok':
      return { tone: 'success', key: 'ok', values: { total: run.total } }
    case 'clean':
      return { tone: 'success', key: 'clean', values: { unchecked: unchecked.length } }
    case 'drift':
      return {
        tone: 'attention',
        key: 'drift',
        values: { count: drifted.length, steps: drifted.join(', ') },
      }
    case 'failed':
      return {
        tone: 'attention',
        key: 'failed',
        values: { step: run.step, total: run.total, code: run.exit_code },
      }
  }
}
