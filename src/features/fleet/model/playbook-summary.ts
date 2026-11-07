import type { MachinePlaybook } from '../api/fleet'

export const SHOWN_PLAYBOOKS = 2

export type PlaybookSummary = { shown: MachinePlaybook[]; more: number; outdated: boolean }

export function playbookSummary(playbooks: readonly MachinePlaybook[]): PlaybookSummary {
  return {
    shown: playbooks.slice(0, SHOWN_PLAYBOOKS),
    more: Math.max(0, playbooks.length - SHOWN_PLAYBOOKS),
    outdated: playbooks.some((playbook) => !playbook.current),
  }
}
