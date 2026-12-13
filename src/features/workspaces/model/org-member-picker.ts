import type { Member, OrganizationMember } from '../api/workspaces'

export function memberLabel(member: Pick<OrganizationMember, 'user_id' | 'username' | 'email'>) {
  return member.username ?? member.email ?? `#${member.user_id}`
}

export function pickableMembers(
  organizationMembers: readonly OrganizationMember[],
  teamMembers: readonly Pick<Member, 'user_id'>[],
  query: string,
): OrganizationMember[] {
  const inTeam = new Set(teamMembers.map((member) => member.user_id))
  const needle = query.trim().toLowerCase()
  return organizationMembers
    .filter((member) => !inTeam.has(member.user_id))
    .filter(
      (member) =>
        needle === '' ||
        (member.username ?? '').toLowerCase().includes(needle) ||
        (member.email ?? '').toLowerCase().includes(needle),
    )
    .sort((a, b) =>
      memberLabel(a).localeCompare(memberLabel(b), undefined, { sensitivity: 'base' }),
    )
}
