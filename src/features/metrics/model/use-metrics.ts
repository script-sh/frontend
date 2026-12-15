'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/shared/lib/query/query-keys'
import {
  getAvailability,
  getForecast,
  getMachineMetrics,
  getMachineMetricsSummary,
  getSparklines,
  type SparklineMetric,
} from '../api/metrics'
import type { MetricsRange } from './range'

const REFRESH_MS = 20_000
const SPARKLINE_REFRESH_MS = 60_000
export const SPARKLINE_BATCH = 100

export function useForecast(id: string) {
  return useQuery({
    queryKey: queryKeys.machineForecast(id),
    queryFn: () => getForecast(id),
    refetchInterval: SPARKLINE_REFRESH_MS,
    retry: false,
  })
}

export function useAvailability(id: string) {
  return useQuery({
    queryKey: queryKeys.machineAvailability(id),
    queryFn: () => getAvailability(id),
    refetchInterval: SPARKLINE_REFRESH_MS,
    retry: false,
  })
}

export function useMachineMetrics(id: string, range: MetricsRange) {
  return useQuery({
    queryKey: queryKeys.machineMetrics(id, range),
    queryFn: () => getMachineMetrics(id, range),
    placeholderData: keepPreviousData,
    refetchInterval: REFRESH_MS,
    retry: false,
  })
}

export function useMachineMetricsSummary(id: string, range: MetricsRange) {
  return useQuery({
    queryKey: queryKeys.machineMetricsSummary(id, range),
    queryFn: () => getMachineMetricsSummary(id, range),
    placeholderData: keepPreviousData,
    refetchInterval: REFRESH_MS,
    retry: false,
  })
}

export function useSparklines(
  workspaceId: string | null,
  machineIds: readonly string[],
  metric: SparklineMetric,
) {
  const ids = machineIds.slice(0, SPARKLINE_BATCH)
  return useQuery({
    queryKey: queryKeys.fleetSparklines(workspaceId ?? '', metric, ids),
    queryFn: () => getSparklines(workspaceId ?? '', ids, metric),
    enabled: workspaceId !== null && ids.length > 0,
    placeholderData: keepPreviousData,
    refetchInterval: SPARKLINE_REFRESH_MS,
    retry: false,
  })
}
