import type { AlertMetric, AlertRule, RuleRequest, Severity } from '../api/alerts'

export type RuleDraft = {
  name: string
  metric: AlertMetric
  operator: '>' | '<'
  threshold: string
  forMinutes: string
  severity: Severity
  mount: string
  selector: string
}

export type DraftProblem = 'name' | 'threshold' | 'range' | 'minutes' | 'mount'

const PERCENT_METRICS: readonly AlertMetric[] = [
  'cpu',
  'memory_percent',
  'disk_percent',
  'inodes_percent',
]
const MOUNT_METRICS: readonly AlertMetric[] = ['disk_percent', 'inodes_percent']
const MAX_NAME = 100
const MAX_MOUNT = 200
const MAX_MINUTES = 1440

export function isPercent(metric: AlertMetric): boolean {
  return PERCENT_METRICS.includes(metric)
}

export function hasMount(metric: AlertMetric): boolean {
  return MOUNT_METRICS.includes(metric)
}

export function isSilent(metric: AlertMetric): boolean {
  return metric === 'silent'
}

export function emptyDraft(): RuleDraft {
  return {
    name: '',
    metric: 'cpu',
    operator: '>',
    threshold: '90',
    forMinutes: '5',
    severity: 'warning',
    mount: '',
    selector: '',
  }
}

export function selectorText(selector: Record<string, string>): string {
  return Object.entries(selector)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join('\n')
}

export function selectorLines(text: string): string[] {
  return text
    .split(/[\n,]/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
}

export function draftOf(rule: AlertRule): RuleDraft {
  return {
    name: rule.name,
    metric: rule.metric,
    operator: rule.operator,
    threshold: String(rule.threshold),
    forMinutes: String(rule.for_minutes),
    severity: rule.severity,
    mount: rule.mount ?? '',
    selector: selectorText(rule.selector),
  }
}

export function problemOf(draft: RuleDraft): DraftProblem | null {
  const name = draft.name.trim()
  if (name.length === 0 || name.length > MAX_NAME) return 'name'
  if (!isSilent(draft.metric)) {
    const threshold = Number(draft.threshold)
    if (draft.threshold.trim() === '' || !Number.isFinite(threshold)) return 'threshold'
    if (isPercent(draft.metric) && (threshold < 0 || threshold > 100)) return 'range'
    if (threshold < 0) return 'range'
    const minutes = Number(draft.forMinutes)
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > MAX_MINUTES) return 'minutes'
  }
  const mount = draft.mount.trim()
  if (
    mount !== '' &&
    (!hasMount(draft.metric) || !mount.startsWith('/') || mount.length > MAX_MOUNT)
  ) {
    return 'mount'
  }
  return null
}

export function requestOf(draft: RuleDraft): RuleRequest {
  const silent = isSilent(draft.metric)
  const mount = draft.mount.trim()
  return {
    name: draft.name.trim(),
    metric: draft.metric,
    operator: silent ? '>' : draft.operator,
    threshold: silent ? 0 : Number(draft.threshold),
    for_minutes: silent ? 0 : Number(draft.forMinutes),
    severity: draft.severity,
    mount: hasMount(draft.metric) && mount !== '' ? mount : null,
    selector: selectorLines(draft.selector),
  }
}

export function isMuted(rule: AlertRule, now: number = Date.now()): boolean {
  return rule.muted_until !== null && Date.parse(rule.muted_until) > now
}
