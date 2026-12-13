'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import {
  deleteInvitation,
  deleteMember,
  deleteWorkspace,
  getInvitations,
  getMembers,
  type Invitation,
  type Member,
  patchMember,
  patchWorkspace,
  postInvitation,
  postWorkspaceRestore,
  type WorkspaceRole,
} from '../api/workspaces'
import { useCurrentWorkspace } from './use-workspaces'

export function asApiError(cause: unknown): ApiError | null {
  if (cause === null || cause === undefined) return null
  return ApiError.is(cause) ? cause : normalizeThrown(cause)
}

export type WorkspaceAdmin = {
  members: Member[] | undefined
  membersError: ApiError | null
  invitations: Invitation[] | undefined
  rename(name: string): void
  renaming: boolean
  renameError: ApiError | null
  changeRole(userId: number, role: WorkspaceRole): void
  remove(userId: number, onDone?: () => void): void
  memberError: ApiError | null
  invite(email: string, role: WorkspaceRole, onDone: () => void): void
  inviting: boolean
  inviteError: ApiError | null
  revokeInvitation(id: number): void
  removeWorkspace(): void
  removing: boolean
  removed: boolean
  restore(): void
  restoring: boolean
  lifecycleError: ApiError | null
}

export function useWorkspaceAdmin(id: string, canManage: boolean, isTeam: boolean): WorkspaceAdmin {
  const queryClient = useQueryClient()
  const { select } = useCurrentWorkspace()
  const refreshWorkspaces = (): void => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.workspaces })
    void queryClient.invalidateQueries({ queryKey: queryKeys.organizations })
  }
  const refreshMembers = (): void => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.workspaceMembers(id) })
    refreshWorkspaces()
  }
  const refreshInvitations = (): void =>
    void queryClient.invalidateQueries({ queryKey: queryKeys.workspaceInvitations(id) })

  const members = useQuery({
    queryKey: queryKeys.workspaceMembers(id),
    queryFn: () => getMembers(id),
    enabled: isTeam,
  })
  const invitations = useQuery({
    queryKey: queryKeys.workspaceInvitations(id),
    queryFn: () => getInvitations(id),
    enabled: canManage && isTeam,
  })

  const rename = useMutation({
    mutationFn: (name: string) => patchWorkspace(id, name),
    onSuccess: refreshWorkspaces,
  })
  const changeRole = useMutation({
    mutationFn: (change: { userId: number; role: WorkspaceRole }) =>
      patchMember(id, change.userId, change.role),
    onSettled: refreshMembers,
  })
  const remove = useMutation({
    mutationFn: (userId: number) => deleteMember(id, userId),
    onSettled: refreshMembers,
  })
  const invite = useMutation({
    mutationFn: (body: { email: string; role: WorkspaceRole }) => postInvitation(id, body),
    onSuccess: refreshInvitations,
  })
  const revoke = useMutation({
    mutationFn: (invitationId: number) => deleteInvitation(id, invitationId),
    onSettled: refreshInvitations,
  })
  const removeWorkspace = useMutation({
    mutationFn: () => deleteWorkspace(id),
    onSuccess: () => {
      select(null)
      refreshWorkspaces()
      void queryClient.invalidateQueries({ queryKey: ['playbooks'] })
    },
  })
  const restore = useMutation({
    mutationFn: () => postWorkspaceRestore(id),
    onSuccess: () => {
      removeWorkspace.reset()
      refreshWorkspaces()
    },
  })

  return {
    members: members.data?.items,
    membersError: members.data === undefined ? asApiError(members.error) : null,
    invitations: invitations.data?.items,
    rename: (name) => rename.mutate(name),
    renaming: rename.isPending,
    renameError: asApiError(rename.error),
    changeRole: (userId, role) => changeRole.mutate({ userId, role }),
    remove: (userId, onDone) => remove.mutate(userId, { onSuccess: () => onDone?.() }),
    memberError: asApiError(changeRole.error) ?? asApiError(remove.error),
    invite: (email, role, onDone) => invite.mutate({ email, role }, { onSuccess: onDone }),
    inviting: invite.isPending,
    inviteError: asApiError(invite.error),
    revokeInvitation: (invitationId) => revoke.mutate(invitationId),
    removeWorkspace: () => removeWorkspace.mutate(),
    removing: removeWorkspace.isPending,
    removed: removeWorkspace.isSuccess,
    restore: () => restore.mutate(),
    restoring: restore.isPending,
    lifecycleError: asApiError(removeWorkspace.error) ?? asApiError(restore.error),
  }
}
