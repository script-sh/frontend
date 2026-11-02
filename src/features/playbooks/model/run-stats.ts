import type { RunResponse } from '../api/types'

export function stopsByStep(runs: readonly RunResponse[]): Array<{ step: number; count: number }> {
  const counts = new Map<number, number>()
  for (const run of runs) {
    if (run.status !== 'failed') continue
    counts.set(run.step, (counts.get(run.step) ?? 0) + 1)
  }
  return [...counts.entries()]
    .map(([step, count]) => ({ step, count }))
    .sort((left, right) => right.count - left.count || left.step - right.step)
}
