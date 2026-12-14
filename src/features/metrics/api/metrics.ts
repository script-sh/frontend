import { apiPaths } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'

export type MetricValues = Record<string, number | null>

export type MetricPoint = { at: string; values: MetricValues | null }

export type MetricsSeries = {
  range: string
  step_seconds: number
  points: MetricPoint[]
  disks: { mount: string; points: MetricPoint[] }[]
}

export type MetricSummary = { avg: number | null; p95: number | null; max: number | null }

export type MetricsSummary = { range: string; metrics: Record<string, MetricSummary> }

export type SparklineMetric = 'cpu' | 'memory' | 'net' | 'disk_io'

export type Sparklines = {
  metric: SparklineMetric
  step_seconds: number
  series: Record<string, (number | null)[]>
}

export function getMachineMetrics(id: string, range: string): Promise<MetricsSeries> {
  return apiJson<MetricsSeries>({ path: apiPaths.machineMetrics(id, range), auth: 'required' })
}

export function getMachineMetricsSummary(id: string, range: string): Promise<MetricsSummary> {
  return apiJson<MetricsSummary>({
    path: apiPaths.machineMetricsSummary(id, range),
    auth: 'required',
  })
}

export function getSparklines(
  workspaceId: string,
  machineIds: readonly string[],
  metric: SparklineMetric,
): Promise<Sparklines> {
  return apiJson<Sparklines>({
    path: apiPaths.fleetSparklines(workspaceId, machineIds, metric),
    auth: 'required',
  })
}
