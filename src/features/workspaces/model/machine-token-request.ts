import type { MachineTokenRequest } from '../api/machine-tokens'

export type TokenScope = { kind: 'all' } | { kind: 'chosen'; playbookIds: readonly string[] }

export const EXPIRY_CHOICES = [null, 30, 90, 365] as const

export type ExpiryChoice = (typeof EXPIRY_CHOICES)[number]

export function machineTokenRequest(
  name: string,
  scope: TokenScope,
  expiry: ExpiryChoice,
): MachineTokenRequest | null {
  const label = name.trim()
  if (label === '') return null
  if (scope.kind === 'chosen' && scope.playbookIds.length === 0) return null
  return {
    name: label,
    ...(scope.kind === 'chosen' ? { playbook_ids: [...scope.playbookIds] } : {}),
    ...(expiry === null ? {} : { expires_in_days: expiry }),
  }
}
