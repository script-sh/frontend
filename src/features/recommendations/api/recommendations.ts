import { apiPaths } from '@/shared/config/api-paths'
import { apiJson, apiVoid } from '@/shared/lib/http/client'

export const RECOMMENDATION_GROUPS = [
  'security',
  'updates',
  'cleanup',
  'maybe_unused',
  'exposure',
] as const

export type RecommendationGroup = (typeof RECOMMENDATION_GROUPS)[number]

export type Recommendation = {
  rule: string
  subject: string
  group: RecommendationGroup
  confidence: 'certain' | 'likely' | 'possible'
  evidence: Record<string, unknown>
  step: Record<string, unknown> | null
  saves_mb: number | null
  dismissed: boolean
  computed_at: string
}

export type RecommendationList = { items: Recommendation[]; saves_mb: number }

export type RuleTotal = {
  rule: string
  group: RecommendationGroup
  machines: number
  findings: number
  saves_mb: number
}

export type RecommendationSummary = { rules: RuleTotal[]; saves_mb: number }

export type RecommendationDraft = {
  ok: boolean
  title: string
  targets: string[]
  steps: { payload: Record<string, unknown>; context: Record<string, unknown> | null }[]
  notes: string[]
  findings: { field: string; code: string; message: string }[]
  required_variables: string[]
}

export type RecommendationKey = { rule: string; subject: string }

export function listRecommendations(
  machineId: string,
  includeDismissed: boolean,
): Promise<RecommendationList> {
  return apiJson<RecommendationList>({
    path: apiPaths.machineRecommendations(machineId, includeDismissed),
    auth: 'required',
  })
}

export function dismissRecommendation(
  machineId: string,
  body: RecommendationKey & { reason?: string },
): Promise<void> {
  return apiVoid({
    path: apiPaths.machineRecommendationDismiss(machineId),
    method: 'POST',
    body,
    auth: 'required',
  })
}

export function draftRecommendations(
  machineId: string,
  items: RecommendationKey[],
): Promise<RecommendationDraft> {
  return apiJson<RecommendationDraft>({
    path: apiPaths.machineRecommendationDraft(machineId),
    method: 'POST',
    body: { items },
    auth: 'required',
    timeoutMs: 30_000,
  })
}

export function getRecommendationSummary(workspaceId: string): Promise<RecommendationSummary> {
  return apiJson<RecommendationSummary>({
    path: apiPaths.recommendationSummary(workspaceId),
    auth: 'required',
  })
}
