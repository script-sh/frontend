import type { Machine } from '../api/machines'

export type MachineLabel =
  | { kind: 'machine'; name: string | null }
  | { kind: 'member'; username: string | null; tokenName: string | null }
  | { kind: 'anonymous'; address: string | null; network: boolean }

export function machineLabel(machine: Machine): MachineLabel {
  if (machine.kind === 'machine') return { kind: 'machine', name: machine.token_name }
  if (machine.kind === 'member') {
    return { kind: 'member', username: machine.username, tokenName: machine.token_name }
  }
  return {
    kind: 'anonymous',
    address: machine.address,
    network: machine.address?.includes('/') ?? false,
  }
}
