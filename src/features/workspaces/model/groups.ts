import type { Organization, OrganizationRole, Workspace } from '../api/workspaces'

export type OrganizationGroup = {
  id: string
  name: string
  role: OrganizationRole | null
  teams: Workspace[]
}

export type WorkspaceGroups = {
  personal: Workspace[]
  teams: Workspace[]
  organizations: OrganizationGroup[]
}

const byName = (a: { name: string }, b: { name: string }): number =>
  a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })

export function groupWorkspaces(
  workspaces: readonly Workspace[],
  organizationList: readonly Organization[] = [],
): WorkspaceGroups {
  const personal: Workspace[] = []
  const teams: Workspace[] = []
  const organizations = new Map<string, OrganizationGroup>()
  for (const { id, name, role } of organizationList) {
    organizations.set(id, { id, name, role, teams: [] })
  }
  for (const workspace of workspaces) {
    if (workspace.kind === 'personal') {
      personal.push(workspace)
    } else if (workspace.organization === null) {
      teams.push(workspace)
    } else {
      const { id, name, role } = workspace.organization
      const group = organizations.get(id) ?? { id, name, role, teams: [] }
      group.teams.push(workspace)
      organizations.set(id, group)
    }
  }
  const sortedOrganizations = [...organizations.values()].sort(byName)
  for (const group of sortedOrganizations) group.teams.sort(byName)
  return { personal, teams: teams.sort(byName), organizations: sortedOrganizations }
}
