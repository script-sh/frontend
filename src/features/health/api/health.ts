import { apiPaths } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'

export const HEALTH_CATEGORIES = [
  'security',
  'reliability',
  'performance',
  'hygiene',
  'compliance',
] as const

export type HealthCategory = (typeof HEALTH_CATEGORIES)[number]
export type HealthGrade = 'good' | 'fair' | 'poor' | 'critical' | 'unknown'

export type Deduction = {
  check: string
  category: HealthCategory
  points: number
  evidence: string
}

export type MachineHealthResponse = {
  score: number | null
  grade: HealthGrade
  categories: Partial<Record<HealthCategory, number>>
  deductions: Deduction[]
  coverage: number
  computed_at: string
}

export type FleetHealthResponse = {
  machines: number
  scored: number
  average: number | null
  grades: Partial<Record<HealthGrade, number>>
  categories: Partial<Record<HealthCategory, number>>
  worst: { machine_id: string; name: string; score: number }[]
  trend: { day: string; score: number; categories: Partial<Record<HealthCategory, number>> }[]
}

export function getMachineHealth(id: string): Promise<MachineHealthResponse> {
  return apiJson<MachineHealthResponse>({ path: apiPaths.machineHealth(id), auth: 'required' })
}

export function getFleetHealth(workspaceId: string): Promise<FleetHealthResponse> {
  return apiJson<FleetHealthResponse>({
    path: apiPaths.workspaceHealth(workspaceId),
    auth: 'required',
  })
}
