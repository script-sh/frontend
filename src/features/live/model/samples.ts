import type { LiveMetrics, LiveSample } from '../api/live'

export const KEEP = 150

function finite(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

export function parseSample(id: string | null, data: string): LiveSample | null {
  if (id === null) return null
  try {
    const value: unknown = JSON.parse(data)
    if (typeof value !== 'object' || value === null) return null
    const { at, metrics } = value as { at?: unknown; metrics?: Record<string, unknown> }
    const when = typeof at === 'string' ? Date.parse(at) : Number.NaN
    if (Number.isNaN(when) || typeof metrics !== 'object' || metrics === null) return null
    const cores = Array.isArray(metrics.cpu_per_core)
      ? metrics.cpu_per_core.filter((core): core is number => finite(core) !== null)
      : []
    return {
      id,
      at: when,
      metrics: {
        cpu_percent_avg: finite(metrics.cpu_percent_avg),
        cpu_per_core: cores,
        load1: finite(metrics.load1) ?? 0,
        memory_used_mb: finite(metrics.memory_used_mb) ?? 0,
        memory_cached_mb: finite(metrics.memory_cached_mb) ?? 0,
        memory_total_mb: finite(metrics.memory_total_mb) ?? 0,
        swap_used_mb: finite(metrics.swap_used_mb) ?? 0,
        disk_read_bps: finite(metrics.disk_read_bps),
        disk_write_bps: finite(metrics.disk_write_bps),
        net_rx_bps: finite(metrics.net_rx_bps),
        net_tx_bps: finite(metrics.net_tx_bps),
      },
    }
  } catch {
    return null
  }
}

export function idAfter(candidate: string, seen: string | null): boolean {
  if (seen === null) return true
  const [candidateMs = 0, candidateSeq = 0] = candidate.split('-').map(Number)
  const [seenMs = 0, seenSeq = 0] = seen.split('-').map(Number)
  return candidateMs > seenMs || (candidateMs === seenMs && candidateSeq > seenSeq)
}

export function append(buffer: readonly LiveSample[], sample: LiveSample): LiveSample[] {
  const last = buffer[buffer.length - 1]
  if (last !== undefined && !idAfter(sample.id, last.id)) return [...buffer]
  const next = [...buffer, sample]
  return next.length > KEEP ? next.slice(next.length - KEEP) : next
}

export type MemoryParts = { used: number; cached: number; free: number }

export function memoryParts(metrics: LiveMetrics): MemoryParts | null {
  const total = metrics.memory_total_mb
  if (total <= 0) return null
  const used = Math.min(metrics.memory_used_mb, total)
  const cached = Math.min(metrics.memory_cached_mb, total - used)
  return { used, cached, free: total - used - cached }
}

export function heatRows(
  buffer: readonly LiveSample[],
  columns: number,
): { core: number; cells: (number | null)[] }[] {
  const recent = buffer.slice(-columns)
  const cores = Math.max(0, ...recent.map((sample) => sample.metrics.cpu_per_core.length))
  return Array.from({ length: cores }, (_, core) => ({
    core,
    cells: recent.map((sample) => sample.metrics.cpu_per_core[core] ?? null),
  }))
}
