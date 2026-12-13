import type { OrganizationInvitationResult, Workspace } from '../api/workspaces'

export type InvitationLanding =
  | { kind: 'team'; workspaceId: string }
  | { kind: 'organization-team'; workspaceId: string }
  | { kind: 'home' }

export function invitationLanding(
  result: OrganizationInvitationResult,
  workspaces: readonly Workspace[],
): InvitationLanding {
  if (result.team_granted && result.team_id !== null) {
    return { kind: 'team', workspaceId: result.team_id }
  }
  const first = workspaces.find(
    (workspace) => workspace.organization?.id === result.organization.id,
  )
  return first === undefined
    ? { kind: 'home' }
    : { kind: 'organization-team', workspaceId: first.id }
}
