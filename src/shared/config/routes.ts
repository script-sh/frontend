export type Href = string & { readonly __brand: 'Href' }

const href = (value: string): Href => value as Href

export type LoginNotice = 'password-changed' | 'deactivated' | 'session-ended'

const withQuery = (path: string, params: Record<string, string | undefined>): Href => {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) search.set(key, value)
  }
  const query = search.toString()
  return href(query.length > 0 ? `${path}?${query}` : path)
}

const pageParam = (page: number | undefined): string | undefined =>
  page !== undefined && page > 1 ? String(page) : undefined

export type FleetQuery = {
  q?: string | undefined
  selector?: string | undefined
  status?: string | undefined
  playbook?: string | undefined
  page?: number | undefined
}

export type ExploreQuery = {
  q?: string | undefined
  tag?: string | undefined
  os?: string | undefined
  author?: string | undefined
  sort?: 'popular' | 'recent' | undefined
  page?: number | undefined
}

export type PlaybookViewMode = 'steps' | 'script'
export type AssistantMode = 'general' | 'playbook'

export type LegacyPlaybookTab = 'steps' | 'script' | 'machines'

export const routes: {
  home(): Href
  playbooks(q?: {
    page?: number | undefined
    q?: string | undefined
    tag?: string | undefined
  }): Href
  assistantChat(id: string, q?: { mode?: AssistantMode }): Href
  assistantPlaybook(): Href
  login(q?: { next?: string; notice?: LoginNotice }): Href
  loginCode(q?: { next?: string }): Href
  signup(): Href
  forgotPassword(): Href
  resetPassword(q: { token: string }): Href
  verifyEmail(q: { token: string }): Href
  reactivate(q: { token: string }): Href
  profile(username: string): Href
  settings(): Href
  settingsSecurity(): Href
  oauthReturn(provider: string): Href
  explore(q?: ExploreQuery): Href
  fleet(q?: FleetQuery): Href
  fleetSearch(q?: {
    q?: string | undefined
    kind?: string | undefined
    version?: string | undefined
    page?: number | undefined
  }): Href
  fleetChanges(): Href
  fleetMap(): Href
  fleetConsistency(): Href
  fleetServices(): Href
  fleetDashboard(): Href
  fleetMachine(id: string, q?: { tab?: string | undefined; range?: string | undefined }): Href
  connect(): Href
  exploreEntry(id: string): Href
  newPlaybook(q?: { from?: string }): Href
  playbook(id: string, q?: { view?: PlaybookViewMode | undefined }): Href
  playbookEdit(id: string): Href
  playbookSettings(id: string): Href
  playbookVersions(id: string, q?: { page?: number }): Href
  playbookVersion(playbookId: string, versionId: string): Href
  playbookRun(id: string): Href
  playbookActivity(id: string): Href
  playbookCompare(id: string, q?: { base: string; head: string }): Href
  workspace(id: string, q?: { tab?: string | undefined }): Href
  operator(workspaceId: string, operatorId: string): Href
  requests(q?: { state?: 'all' | undefined; page?: number | undefined }): Href
  request(id: string): Href
  invite(q: { token: string }): Href
  organizationInvite(q: { token: string }): Href
  welcome(): Href
} = {
  home: () => href('/'),
  playbooks: (q) => withQuery('/playbooks', { q: q?.q, tag: q?.tag, page: pageParam(q?.page) }),
  assistantChat: (id, q) => withQuery(`/assistant/${encodeURIComponent(id)}`, { mode: q?.mode }),
  assistantPlaybook: () => href('/assistant/playbook'),
  login: (q) => withQuery('/login', { next: q?.next, notice: q?.notice }),
  loginCode: (q) => withQuery('/login/code', { next: q?.next }),
  signup: () => href('/signup'),
  forgotPassword: () => href('/forgot-password'),
  resetPassword: (q) => withQuery('/reset-password', { token: q.token }),
  verifyEmail: (q) => withQuery('/verify-email', { token: q.token }),
  reactivate: (q) => withQuery('/reactivate', { token: q.token }),
  profile: (username) => href(`/u/${encodeURIComponent(username)}`),
  settings: () => href('/settings'),
  settingsSecurity: () => href('/settings/security'),
  oauthReturn: (provider) => href(`/oauth/${encodeURIComponent(provider)}`),
  explore: (q) =>
    withQuery('/explore', {
      q: q?.q,
      tag: q?.tag,
      os: q?.os,
      author: q?.author,
      sort: q?.sort === 'recent' ? 'recent' : undefined,
      page: pageParam(q?.page),
    }),
  exploreEntry: (id) => href(`/explore/${encodeURIComponent(id)}`),
  fleet: (q) =>
    withQuery('/fleet', {
      q: q?.q,
      selector: q?.selector,
      status: q?.status,
      playbook: q?.playbook,
      page: pageParam(q?.page),
    }),
  fleetChanges: () => '/fleet/changes' as Href,
  fleetMap: () => '/fleet/map' as Href,
  fleetConsistency: () => '/fleet/consistency' as Href,
  fleetServices: () => '/fleet/services' as Href,
  fleetDashboard: () => '/fleet/dashboard' as Href,
  fleetSearch: (q) =>
    withQuery('/fleet/search', {
      q: q?.q,
      kind: q?.kind,
      version: q?.version,
      page: pageParam(q?.page),
    }),
  fleetMachine: (id, q) =>
    withQuery(`/fleet/${encodeURIComponent(id)}`, { tab: q?.tab, range: q?.range }),
  connect: () => href('/connect'),
  operator: (workspaceId, operatorId) =>
    href(
      `/workspaces/${encodeURIComponent(workspaceId)}/operators/${encodeURIComponent(operatorId)}`,
    ),
  requests: (q) => withQuery('/requests', { state: q?.state, page: pageParam(q?.page) }),
  request: (id) => href(`/requests/${encodeURIComponent(id)}`),
  newPlaybook: (q) => withQuery('/playbooks/new', { from: q?.from }),
  playbook: (id, q) =>
    withQuery(`/playbooks/${encodeURIComponent(id)}`, {
      view: q?.view === 'script' ? 'script' : undefined,
    }),
  playbookEdit: (id) => href(`/playbooks/${encodeURIComponent(id)}/edit`),
  playbookSettings: (id) => href(`/playbooks/${encodeURIComponent(id)}/settings`),
  playbookVersions: (id, q) =>
    withQuery(`/playbooks/${encodeURIComponent(id)}/versions`, { page: pageParam(q?.page) }),
  playbookVersion: (playbookId, versionId) =>
    href(`/playbooks/${encodeURIComponent(playbookId)}/versions/${encodeURIComponent(versionId)}`),
  playbookRun: (id) => href(`/playbooks/${encodeURIComponent(id)}/run`),
  playbookActivity: (id) => href(`/playbooks/${encodeURIComponent(id)}/activity`),
  playbookCompare: (id, q) =>
    withQuery(`/playbooks/${encodeURIComponent(id)}/compare`, { base: q?.base, head: q?.head }),
  workspace: (id, q) => withQuery(`/workspaces/${encodeURIComponent(id)}`, { tab: q?.tab }),
  invite: (q) => withQuery('/invite', { token: q.token }),
  organizationInvite: (q) => withQuery('/invite/organization', { token: q.token }),
  welcome: () => href('/welcome'),
}

export const invitePathPrefix = '/invite'

export const legacyPlaybookList = (search: URLSearchParams): Href | null => {
  const q = search.get('q')
  const tag = search.get('tag')
  const page = search.get('page')
  if (q === null && tag === null && page === null) return null
  const pageNumber = page === null ? undefined : Number.parseInt(page, 10)
  return routes.playbooks({
    q: q ?? undefined,
    tag: tag ?? undefined,
    page: pageNumber !== undefined && Number.isFinite(pageNumber) ? pageNumber : undefined,
  })
}

export const legacyPlaybookTab = (id: string, tab: LegacyPlaybookTab): Href => {
  switch (tab) {
    case 'steps':
      return routes.playbook(id)
    case 'script':
      return routes.playbook(id, { view: 'script' })
    case 'machines':
      return routes.playbookActivity(id)
  }
}
