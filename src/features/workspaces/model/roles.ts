import type { WorkspaceRole } from '../api/workspaces'

export type WorkspacePermission = 'view' | 'edit' | 'manage' | 'own'

const RANK: Record<WorkspaceRole, number> = { viewer: 0, editor: 1, admin: 2, owner: 3 }

const LEAST: Record<WorkspacePermission, WorkspaceRole> = {
  view: 'viewer',
  edit: 'editor',
  manage: 'admin',
  own: 'owner',
}

export const ROLES: readonly WorkspaceRole[] = ['owner', 'admin', 'editor', 'viewer']

export function allows(role: WorkspaceRole | null, permission: WorkspacePermission): boolean {
  return role !== null && RANK[role] >= RANK[LEAST[permission]]
}

export function outranks(actor: WorkspaceRole, other: WorkspaceRole): boolean {
  return actor === 'owner' || RANK[actor] > RANK[other]
}

export function grantableRoles(actor: WorkspaceRole): WorkspaceRole[] {
  return ROLES.filter((role) => outranks(actor, role))
}

export function invitableRoles(actor: WorkspaceRole): WorkspaceRole[] {
  return grantableRoles(actor).filter((role) => role !== 'owner')
}
