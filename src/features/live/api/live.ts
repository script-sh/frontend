import { apiPaths } from '@/shared/config/api-paths'
import { apiJson, apiStream } from '@/shared/lib/http/client'

export type LiveWindow = { live_until: string; interval_seconds: number }

export type LiveMetrics = {
  cpu_percent_avg: number | null
  cpu_per_core: number[]
  load1: number
  memory_used_mb: number
  memory_cached_mb: number
  memory_total_mb: number
  swap_used_mb: number
  disk_read_bps: number | null
  disk_write_bps: number | null
  net_rx_bps: number | null
  net_tx_bps: number | null
}

export type LiveSample = { id: string; at: number; metrics: LiveMetrics }

export function startLive(machineId: string): Promise<LiveWindow> {
  return apiJson<LiveWindow>({
    path: apiPaths.machineLive(machineId),
    method: 'POST',
    auth: 'required',
  })
}

export function openLive(
  machineId: string,
  signal: AbortSignal,
): Promise<ReadableStream<Uint8Array>> {
  return apiStream({ path: apiPaths.machineLiveStream(machineId), auth: 'required', signal })
}
