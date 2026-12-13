import { apiPaths } from '@/shared/config/api-paths'
import { apiJson, apiVoid } from '@/shared/lib/http/client'

export type WorkspaceRole = 'owner' | 'admin' | 'editor' | 'viewer'
export type WorkspaceKind = 'personal' | 'team'
export type OrganizationRole = 'owner' | 'admin' | 'member'

export type WorkspaceOrganization = {
  id: string
  name: string
  role: OrganizationRole | null
}

export type Workspace = {
  id: string
  kind: WorkspaceKind
  name: string
  role: WorkspaceRole
  member_count: number
  created_at: string
  organization: WorkspaceOrganization | null
}

export type Member = {
  user_id: number
  username: string | null
  email: string | null
  role: WorkspaceRole
  joined_at: string
}

export type Invitation = {
  id: number
  email: string
  role: WorkspaceRole
  created_at: string
  expires_at: string
}

export type InvitationPreview = {
  workspace_name: string
  role: WorkspaceRole
  invited_by: string | null
  email: string
  expires_at: string
}

export function getWorkspaces(): Promise<{ items: Workspace[] }> {
  return apiJson<{ items: Workspace[] }>({ path: apiPaths.workspaces, auth: 'required' })
}

export function getOrganizations(): Promise<{ items: Organization[] }> {
  return apiJson<{ items: Organization[] }>({ path: apiPaths.organizations, auth: 'required' })
}

export function postWorkspace(name: string): Promise<Workspace> {
  return apiJson<Workspace>({
    path: apiPaths.workspaces,
    method: 'POST',
    body: { name },
    auth: 'required',
  })
}

export function patchWorkspace(id: string, name: string): Promise<Workspace> {
  return apiJson<Workspace>({
    path: apiPaths.workspace(id),
    method: 'PATCH',
    body: { name },
    auth: 'required',
  })
}

export function deleteWorkspace(id: string): Promise<void> {
  return apiVoid({ path: apiPaths.workspace(id), method: 'DELETE', auth: 'required' })
}

export function postWorkspaceRestore(id: string): Promise<Workspace> {
  return apiJson<Workspace>({
    path: apiPaths.workspaceRestore(id),
    method: 'POST',
    auth: 'required',
  })
}

export function getMembers(id: string): Promise<{ items: Member[] }> {
  return apiJson<{ items: Member[] }>({ path: apiPaths.workspaceMembers(id), auth: 'required' })
}

export function patchMember(id: string, userId: number, role: WorkspaceRole): Promise<Member> {
  return apiJson<Member>({
    path: apiPaths.workspaceMember(id, userId),
    method: 'PATCH',
    body: { role },
    auth: 'required',
  })
}

export function deleteMember(id: string, userId: number): Promise<void> {
  return apiVoid({ path: apiPaths.workspaceMember(id, userId), method: 'DELETE', auth: 'required' })
}

export function getInvitations(id: string): Promise<{ items: Invitation[] }> {
  return apiJson<{ items: Invitation[] }>({
    path: apiPaths.workspaceInvitations(id),
    auth: 'required',
  })
}

export function postInvitation(
  id: string,
  body: { email: string; role: WorkspaceRole },
): Promise<Invitation> {
  return apiJson<Invitation>({
    path: apiPaths.workspaceInvitations(id),
    method: 'POST',
    body,
    auth: 'required',
  })
}

export function deleteInvitation(id: string, invitationId: number): Promise<void> {
  return apiVoid({
    path: apiPaths.workspaceInvitation(id, invitationId),
    method: 'DELETE',
    auth: 'required',
  })
}

export function postInvitationInspect(token: string): Promise<InvitationPreview> {
  return apiJson<InvitationPreview>({
    path: apiPaths.invitationInspect,
    method: 'POST',
    body: { token },
    auth: 'required',
  })
}

export function postInvitationAccept(token: string): Promise<Workspace> {
  return apiJson<Workspace>({
    path: apiPaths.invitationAccept,
    method: 'POST',
    body: { token },
    auth: 'required',
  })
}

export type OrganizationMember = {
  user_id: number
  username: string | null
  email: string | null
  role: OrganizationRole
  team_ids: string[]
  joined_at: string
}

export type Organization = {
  id: string
  name: string
  role: OrganizationRole
  member_count: number
  team_count: number
  created_at: string
}

export type OrganizationInvitationPreview = {
  organization_name: string
  role: 'admin' | 'member'
  team_name: string | null
  invited_by: string | null
  email: string
  expires_at: string
}

export type OrganizationInvitationResult = {
  organization: Organization
  team_id: string | null
  team_granted: boolean
}

export type Handoff = { code: string; expires_in: number; url: string }

export function getOrganizationMembers(
  organizationId: string,
): Promise<{ items: OrganizationMember[] }> {
  return apiJson<{ items: OrganizationMember[] }>({
    path: apiPaths.organizationMembers(organizationId),
    auth: 'required',
  })
}

export function postTeamMember(
  id: string,
  body: { user_id: number; role: WorkspaceRole },
): Promise<Member> {
  return apiJson<Member>({
    path: apiPaths.workspaceMembers(id),
    method: 'POST',
    body,
    auth: 'required',
  })
}

export function postOrganizationInvitationInspect(
  token: string,
): Promise<OrganizationInvitationPreview> {
  return apiJson<OrganizationInvitationPreview>({
    path: apiPaths.organizationInvitationInspect,
    method: 'POST',
    body: { token },
    auth: 'required',
  })
}

export function postOrganizationInvitationAccept(
  token: string,
): Promise<OrganizationInvitationResult> {
  return apiJson<OrganizationInvitationResult>({
    path: apiPaths.organizationInvitationAccept,
    method: 'POST',
    body: { token },
    auth: 'required',
  })
}

export function postHandoff(organizationId: string | null): Promise<Handoff> {
  return apiJson<Handoff>({
    path: apiPaths.authHandoff,
    method: 'POST',
    body: organizationId === null ? {} : { organization_id: organizationId },
    auth: 'required',
  })
}
