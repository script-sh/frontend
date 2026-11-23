import { type Href, routes } from '@/shared/config/routes'

export const CHECKLIST_IDS = ['server', 'playbook', 'drift', 'assistant', 'invite'] as const

export type ChecklistId = (typeof CHECKLIST_IDS)[number]

export type ChecklistFacts = {
  machines: boolean | undefined
  playbooks: boolean | undefined
  chats: boolean | undefined
  invite: { workspaceId: string; teammates: boolean | undefined } | null
}

export type ChecklistItem = {
  id: ChecklistId
  href: Href
  done: boolean
  manual: boolean
}

export const connectServerHref = (): Href => routes.connect()

export function checklistItems(
  facts: ChecklistFacts,
  ticks: readonly ChecklistId[],
): ChecklistItem[] {
  const items: ChecklistItem[] = [
    { id: 'server', href: connectServerHref(), done: facts.machines === true, manual: false },
    { id: 'playbook', href: routes.newPlaybook(), done: facts.playbooks === true, manual: false },
    { id: 'drift', href: routes.playbooks(), done: ticks.includes('drift'), manual: true },
    { id: 'assistant', href: routes.home(), done: facts.chats === true, manual: false },
  ]
  if (facts.invite === null) return items
  return [
    ...items,
    {
      id: 'invite',
      href: routes.workspace(facts.invite.workspaceId),
      done: facts.invite.teammates === true,
      manual: false,
    },
  ]
}
