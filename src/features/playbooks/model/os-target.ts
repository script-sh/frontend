import type { OsTargetValue } from '../api/types'

export const OS_TARGETS = ['ubuntu', 'debian', 'alpine'] as const

export const OS_TARGET_LABEL: Readonly<Record<OsTargetValue, string>> = {
  ubuntu: 'Ubuntu',
  debian: 'Debian',
  alpine: 'Alpine',
}

export function asOsTarget(value: string): OsTargetValue | null {
  return OS_TARGETS.find((target) => target === value) ?? null
}

export function osTargetLabel(value: string): string {
  const target = asOsTarget(value)
  return target === null ? value : OS_TARGET_LABEL[target]
}

export function asTargets(values: readonly string[]): OsTargetValue[] {
  return OS_TARGETS.filter((target) => values.includes(target))
}

export function isEveryTarget(values: readonly string[]): boolean {
  return OS_TARGETS.every((target) => values.includes(target))
}

export function sameTargets(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((target) => b.includes(target))
}

export function targetsLabel(values: readonly string[], anyLinux: string): string {
  if (isEveryTarget(values)) return anyLinux
  return values.map(osTargetLabel).join(', ')
}
