import { apiPaths } from '@/shared/config/api-paths'
import { apiJson, apiVoid } from '@/shared/lib/http/client'

export const ALERT_METRICS = [
  'cpu',
  'memory_percent',
  'swap_mb',
  'disk_percent',
  'inodes_percent',
  'load_per_cpu',
  'silent',
] as const

export type AlertMetric = (typeof ALERT_METRICS)[number]

export const SEVERITIES = ['info', 'warning', 'critical'] as const

export type Severity = (typeof SEVERITIES)[number]

export type AlertState = 'pending' | 'firing'

export type AlertRule = {
  id: string
  workspace_id: string
  name: string
  metric: AlertMetric
  operator: '>' | '<'
  threshold: number
  for_minutes: number
  severity: Severity
  mount: string | null
  selector: Record<string, string>
  muted_until: string | null
  created_at: string | null
}

export type OpenAlert = {
  rule: AlertRule
  machine_id: string
  machine_name: string
  state: AlertState
  since: string
  value: number | null
}

export type RuleRequest = {
  name: string
  metric: AlertMetric
  operator: '>' | '<'
  threshold: number
  for_minutes: number
  severity: Severity
  mount: string | null
  selector: string[]
}

export type RulePatch = Partial<Omit<RuleRequest, 'metric'>>

export function getAlertRules(workspaceId: string): Promise<AlertRule[]> {
  return apiJson<AlertRule[]>({
    path: apiPaths.workspaceAlertRules(workspaceId),
    auth: 'required',
  })
}

export function getOpenAlerts(workspaceId: string): Promise<OpenAlert[]> {
  return apiJson<{ items: OpenAlert[] }>({
    path: apiPaths.workspaceAlerts(workspaceId),
    auth: 'required',
  }).then((answer) => answer.items)
}

export function createAlertRule(workspaceId: string, body: RuleRequest): Promise<AlertRule> {
  return apiJson<AlertRule>({
    path: apiPaths.workspaceAlertRules(workspaceId),
    method: 'POST',
    body,
    auth: 'required',
  })
}

export function patchAlertRule(id: string, body: RulePatch): Promise<AlertRule> {
  return apiJson<AlertRule>({
    path: apiPaths.alertRule(id),
    method: 'PATCH',
    body,
    auth: 'required',
  })
}

export function deleteAlertRule(id: string): Promise<void> {
  return apiVoid({ path: apiPaths.alertRule(id), method: 'DELETE', auth: 'required' })
}

export function muteAlertRule(id: string, minutes: number): Promise<AlertRule> {
  return apiJson<AlertRule>({
    path: apiPaths.alertRuleMute(id),
    method: 'POST',
    body: { minutes },
    auth: 'required',
  })
}
