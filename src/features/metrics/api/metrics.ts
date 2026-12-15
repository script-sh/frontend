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

import type { DiskForecast } from '../model/forecast'

export type Forecast = { disks: DiskForecast[] }

export function getForecast(id: string): Promise<Forecast> {
  return apiJson<Forecast>({ path: apiPaths.machineForecast(id), auth: 'required' })
}

export type Availability = {
  days: { day: string; up_percent: number | null }[]
  overall_percent: number | null
}

export function getAvailability(id: string): Promise<Availability> {
  return apiJson<Availability>({ path: apiPaths.machineAvailability(id), auth: 'required' })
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
