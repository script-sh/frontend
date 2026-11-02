import { apiPaths } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'

export type RunCounts = { ok: number; clean: number; drift: number; failed: number }

export type DayStats = {
  day: string
  fetches: number
  identities: number
  runs: RunCounts
  seconds_median: number | null
  seconds_p95: number | null
}

export type PeriodTotals = { fetches: number; identities: number; runs: number; finished: number }

export type PlaybookStats = { days: DayStats[]; current: PeriodTotals; previous: PeriodTotals }

export function getPlaybookStats(playbookId: string, days: number): Promise<PlaybookStats> {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
  return apiJson<PlaybookStats>({
    path: apiPaths.playbookStats(playbookId, days, zone),
    auth: 'required',
  })
}
