import type { GateFinding } from './gate-findings'

export const CHECK_KINDS = ['fields', 'systems', 'shell', 'script'] as const

export type CheckKind = (typeof CHECK_KINDS)[number]

const SYSTEM_CODES = new Set(['assert_command_unavailable'])
const SHELL_CODES = new Set([
  'script_check_failed',
  'script_directive_not_allowed',
  'step_check_failed',
])

export function checkKindOf(code: string): CheckKind {
  if (code.startsWith('compiled_script_')) return 'script'
  if (SHELL_CODES.has(code)) return 'shell'
  if (SYSTEM_CODES.has(code) || code.startsWith('package_name_') || code.startsWith('context_')) {
    return 'systems'
  }
  return 'fields'
}

export function countByKind(findings: readonly GateFinding[]): Record<CheckKind, number> {
  const counts: Record<CheckKind, number> = { fields: 0, systems: 0, shell: 0, script: 0 }
  for (const finding of findings) counts[checkKindOf(finding.code)] += 1
  return counts
}

export type FindingGroup = { stepIndex: number | null; findings: GateFinding[] }

export function groupByStep(findings: readonly GateFinding[]): FindingGroup[] {
  const groups = new Map<number | null, GateFinding[]>()
  for (const finding of findings) {
    const group = groups.get(finding.stepIndex)
    if (group === undefined) groups.set(finding.stepIndex, [finding])
    else group.push(finding)
  }
  return [...groups.entries()]
    .map(([stepIndex, grouped]) => ({ stepIndex, findings: grouped }))
    .sort(
      (a, b) => (a.stepIndex ?? Number.MAX_SAFE_INTEGER) - (b.stepIndex ?? Number.MAX_SAFE_INTEGER),
    )
}

export function distinctFindings(findings: readonly GateFinding[]): GateFinding[] {
  const onSteps = new Set(
    findings.filter((finding) => finding.stepIndex !== null).map((finding) => finding.message),
  )
  return findings.filter(
    (finding) =>
      finding.stepIndex !== null ||
      checkKindOf(finding.code) !== 'script' ||
      !onSteps.has(finding.message),
  )
}

export type RepeatedFinding = { finding: GateFinding; times: number; key: string }

export function collapseRepeats(findings: readonly GateFinding[]): RepeatedFinding[] {
  const byKey = new Map<string, RepeatedFinding>()
  for (const finding of findings) {
    const key = `${finding.field}:${finding.code}:${finding.message}`
    const seen = byKey.get(key)
    if (seen === undefined) byKey.set(key, { finding, times: 1, key })
    else seen.times += 1
  }
  return [...byKey.values()]
}
