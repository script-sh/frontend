import type { MachineSummary } from '@/features/fleet'

export type MapMetric = 'cpu' | 'memory' | 'disk'

export type MapGroup = { key: string; machines: MachineSummary[] }

export const NO_GROUP = ''

export function shownValue(machine: MachineSummary, metric: MapMetric): number | null {
  const now = machine.metrics_now
  if (now === null || !machine.online) return null
  if (metric === 'cpu') return now.cpu
  if (metric === 'memory') return now.memory_percent
  return now.disk_max_percent
}

export function labelKeys(machines: readonly MachineSummary[]): string[] {
  return [...new Set(machines.flatMap((machine) => Object.keys(machine.labels)))].sort()
}

export function groupMachines(machines: readonly MachineSummary[], labelKey: string): MapGroup[] {
  const live = machines.filter((machine) => machine.revoked_at === null)
  if (labelKey === NO_GROUP) return [{ key: NO_GROUP, machines: [...live] }]
  const groups = new Map<string, MachineSummary[]>()
  for (const machine of live) {
    const value = machine.labels[labelKey] ?? NO_GROUP
    groups.set(value, [...(groups.get(value) ?? []), machine])
  }
  return [...groups.entries()]
    .sort(([a], [b]) => (a === NO_GROUP ? 1 : b === NO_GROUP ? -1 : a.localeCompare(b)))
    .map(([key, found]) => ({ key, machines: found }))
}

export type Band = 'good' | 'warn' | 'bad' | 'none'

export function bandOf(value: number | null): Band {
  if (value === null) return 'none'
  if (value >= 85) return 'bad'
  if (value >= 60) return 'warn'
  return 'good'
}

export function intensity(value: number | null): number {
  if (value === null) return 0
  return Math.round(35 + Math.min(100, Math.max(0, value)) * 0.65)
}
