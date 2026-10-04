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
