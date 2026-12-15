export type ApiPath = string & { readonly __brand: 'ApiPath' }

const path = (value: string): ApiPath => value as ApiPath

const pageQuery = (q: {
  limit: number
  offset: number
  q?: string | undefined
  tag?: string | undefined
  workspace?: string | null | undefined
}): string => {
  const search = new URLSearchParams({ limit: String(q.limit), offset: String(q.offset) })
  if (q.q !== undefined) search.set('q', q.q)
  if (q.tag !== undefined) search.set('tag', q.tag)
  if (q.workspace !== undefined && q.workspace !== null) search.set('workspace', q.workspace)
  return `?${search.toString()}`
}

const scoped = (base: string, workspace: string | null): string =>
  workspace === null ? base : `${base}?${new URLSearchParams({ workspace }).toString()}`

export type JobListParams = {
  limit: number
  offset?: number | undefined
  dispatchId?: string | undefined
}

const jobQuery = (q: JobListParams): string => {
  const search = new URLSearchParams({ limit: String(q.limit), offset: String(q.offset ?? 0) })
  if (q.dispatchId !== undefined) search.set('dispatch_id', q.dispatchId)
  return search.toString()
}

export type CatalogParams = {
  limit: number
  offset: number
  q?: string | undefined
  tag?: string | undefined
  os_target?: string | undefined
  author?: string | undefined
  sort?: 'popular' | 'recent' | undefined
}

export type FleetSearchParams = {
  q: string
  kind?: string | undefined
  version?: string | undefined
  page?: number | undefined
}

export type ChangeParams = {
  cursor?: number | undefined
  attribution?: string | undefined
  kinds?: readonly string[] | undefined
}

function changeQuery(q: ChangeParams): string {
  const search = new URLSearchParams()
  if (q.cursor !== undefined) search.set('cursor', String(q.cursor))
  if (q.attribution !== undefined) search.set('attribution', q.attribution)
  for (const kind of q.kinds ?? []) search.append('kinds', kind)
  const text = search.toString()
  return text === '' ? '' : `?${text}`
}

export type FleetParams = {
  limit: number
  offset: number
  q?: string | undefined
  selector?: string | undefined
  status?: 'online' | 'offline' | 'revoked' | undefined
  playbook_id?: string | undefined
}

export const apiPaths: {
  checkEmail: ApiPath
  session: ApiPath
  register: ApiPath
  login: ApiPath
  mfa: ApiPath
  mfaSetup: ApiPath
  mfaEnable: ApiPath
  mfaDisable: ApiPath
  mfaRecoveryCodes: ApiPath
  mfaVerify: ApiPath
  loginCodeRequest: ApiPath
  loginCodeVerify: ApiPath
  refresh: ApiPath
  logout: ApiPath
  logoutAll: ApiPath
  passwordForgot: ApiPath
  passwordReset: ApiPath
  passwordChange: ApiPath
  verifyEmailRequest: ApiPath
  verifyEmailConfirm: ApiPath
  reactivateConfirm: ApiPath
  sessions: ApiPath
  sessionById(jti: string): ApiPath
  deactivate: ApiPath
  oauthProviders: ApiPath
  oauthStart(provider: string): ApiPath
  oauthCallback(provider: string): ApiPath
  oauthLinkStart(provider: string): ApiPath
  oauthLink(provider: string): ApiPath
  identities: ApiPath
  catalog(q: CatalogParams): ApiPath
  workspaceMachines(workspaceId: string, q: FleetParams): ApiPath
  machine(id: string): ApiPath
  machineMetrics(id: string, range: string): ApiPath
  machineMetricsSummary(id: string, range: string): ApiPath
  machineAvailability(id: string): ApiPath
  machineForecast(id: string): ApiPath
  fleetSparklines(workspaceId: string, machineIds: readonly string[], metric: string): ApiPath
  workspaceAlertRules(workspaceId: string): ApiPath
  alertRule(id: string): ApiPath
  alertRuleMute(id: string): ApiPath
  workspaceAlerts(workspaceId: string, state?: 'pending' | 'firing'): ApiPath
  machineInventory(id: string): ApiPath
  machineInspections(id: string): ApiPath
  machineLive(id: string): ApiPath
  machineLiveStream(id: string): ApiPath
  inspection(jobId: string): ApiPath
  machineRecommendations(id: string, includeDismissed: boolean): ApiPath
  machineRecommendationDismiss(id: string): ApiPath
  machineRecommendationDraft(id: string): ApiPath
  recommendationSummary(workspaceId: string): ApiPath
  machineScan(id: string): ApiPath
  machineHealth(id: string): ApiPath
  machineChanges(id: string, q: ChangeParams): ApiPath
  workspaceChanges(workspaceId: string, q: ChangeParams): ApiPath
  workspaceChangesCalendar(workspaceId: string, days: number): ApiPath
  workspaceHealth(workspaceId: string): ApiPath
  fleetSearch(workspaceId: string, q: FleetSearchParams): ApiPath
  fleetConsistency(workspaceId: string, label: string, value: string | undefined): ApiPath
  fleetTopology(workspaceId: string): ApiPath
  fleetTopologyRefresh(workspaceId: string): ApiPath
  versionJobs(id: string): ApiPath
  playbookJobs(id: string, q: JobListParams): ApiPath
  machineJobs(id: string, q: JobListParams): ApiPath
  job(id: string): ApiPath
  jobLog(id: string): ApiPath
  jobCancel(id: string): ApiPath
  workspaceAssistant(workspaceId: string): ApiPath
  assistantTranscribe(workspaceId: string): ApiPath
  assistantSessions(
    workspaceId: string,
    q?: { limit: number; before?: string | undefined },
  ): ApiPath
  assistantSession(id: string): ApiPath
  assistantMessages(id: string, q?: { after: number; limit: number }): ApiPath
  assistantStream(id: string, after: number): ApiPath
  assistantStop(id: string): ApiPath
  workspaceOperators(id: string): ApiPath
  workspaceOperatorsFrozen(id: string): ApiPath
  operator(id: string): ApiPath
  operatorPause(id: string): ApiPath
  operatorResume(id: string): ApiPath
  operatorKeys(id: string): ApiPath
  operatorKey(id: string, keyId: string): ApiPath
  operatorEvents(id: string, q: { limit: number; offset: number }): ApiPath
  capabilities: ApiPath
  workspaceChangeRequests(
    id: string,
    q: { state?: string | undefined; limit: number; offset: number },
  ): ApiPath
  changeRequest(id: string): ApiPath
  changeRequestApprove(id: string): ApiPath
  changeRequestReject(id: string): ApiPath
  catalogEntry(id: string): ApiPath
  playbookListing(id: string): ApiPath
  identity(provider: string): ApiPath
  claimUsername: ApiPath
  publicProfile(username: string): ApiPath
  playbooks: ApiPath
  playbookFork: ApiPath
  playbookList(q: {
    limit: number
    offset: number
    q?: string | undefined
    tag?: string | undefined
    workspace?: string | null | undefined
  }): ApiPath
  playbook(id: string): ApiPath
  playbookMove(id: string): ApiPath
  playbookDelete(id: string): ApiPath
  playbookAccess(id: string): ApiPath
  playbookVersions(id: string): ApiPath
  playbookRestore(id: string): ApiPath
  playbookVersionList(id: string, q: { limit: number; offset: number }): ApiPath
  playbookValidate: ApiPath
  playbookGenerate: ApiPath
  generation(workspace: string | null): ApiPath
  signingKey: ApiPath
  playbookTags(id: string): ApiPath
  playbookRuns(id: string, limit: number): ApiPath
  playbookStats(id: string, days: number, zone: string): ApiPath
  playbookIpRules(id: string): ApiPath
  playbookIpRule(id: string, ruleId: number): ApiPath
  version(id: string): ApiPath
  versionScript(id: string): ApiPath
  versionAnalysis(id: string): ApiPath
  versionTarget(id: string, target: string): ApiPath
  versionExplain(id: string): ApiPath
  tags(workspace: string | null): ApiPath
  overview(workspace: string | null): ApiPath
  accessTokens: ApiPath
  accessToken(id: number): ApiPath
  workspaces: ApiPath
  organizations: ApiPath
  workspace(id: string): ApiPath
  workspaceRestore(id: string): ApiPath
  workspaceMembers(id: string): ApiPath
  workspaceMember(id: string, userId: number): ApiPath
  workspaceInvitations(id: string): ApiPath
  workspaceInvitation(id: string, invitationId: number): ApiPath
  workspaceMachineTokens(id: string): ApiPath
  workspaceMachineToken(id: string, tokenId: number): ApiPath
  workspaceOnboardingToken(id: string): ApiPath
  playbookMachines(id: string): ApiPath
  playbookVulnerabilities(id: string): ApiPath
  workspacePolicy(id: string): ApiPath
  workspaceIpRules(id: string): ApiPath
  workspaceIpRule(id: string, ruleId: number): ApiPath
  workspaceActivity(id: string, q: { limit: number; offset: number }): ApiPath
  versionLimits(id: string): ApiPath
  versionHold(id: string): ApiPath
  versionRelease(id: string): ApiPath
  versionApproval(id: string): ApiPath
  workspaceApprovals(id: string): ApiPath
  workspaceChannels(id: string): ApiPath
  workspaceChannel(id: string, channelId: number): ApiPath
  workspaceChannelTest(id: string, channelId: number): ApiPath
  workspaceDeliveries(id: string): ApiPath
  aiProviders(workspaceId: string): ApiPath
  aiProvider(workspaceId: string, providerId: string): ApiPath
  aiProviderTest(workspaceId: string, providerId: string): ApiPath
  aiAssignments(workspaceId: string): ApiPath
  aiAssignment(workspaceId: string, purpose: string): ApiPath
  aiRoutes(workspaceId: string): ApiPath
  aiBudget(workspaceId: string): ApiPath
  aiUsage(workspaceId: string, days: number): ApiPath
  aiPersonLimit(workspaceId: string): ApiPath
  aiChatModels(workspaceId: string): ApiPath
  aiChatModel(workspaceId: string, entryId: string): ApiPath
  aiChatModelDefault(workspaceId: string): ApiPath
  aiCatalog(workspaceId: string, providerId: string): ApiPath
  aiCatalogRefresh(workspaceId: string, providerId: string): ApiPath
  playbookMachineTimeline(id: string, identity: string): ApiPath
  invitationInspect: ApiPath
  invitationAccept: ApiPath
  organizationInvitationInspect: ApiPath
  organizationInvitationAccept: ApiPath
  organizationMembers(organizationId: string): ApiPath
  authHandoff: ApiPath
  onboardingIntent: ApiPath
} = {
  checkEmail: path('/auth/check-email'),
  session: path('/auth/session'),
  register: path('/auth/register'),
  login: path('/auth/login'),
  mfa: path('/auth/mfa'),
  mfaSetup: path('/auth/mfa/setup'),
  mfaEnable: path('/auth/mfa/enable'),
  mfaDisable: path('/auth/mfa/disable'),
  mfaRecoveryCodes: path('/auth/mfa/recovery-codes'),
  mfaVerify: path('/auth/mfa/verify'),
  loginCodeRequest: path('/auth/otp/request'),
  loginCodeVerify: path('/auth/otp/verify'),
  refresh: path('/auth/refresh'),
  logout: path('/auth/logout'),
  logoutAll: path('/auth/logout-all'),
  passwordForgot: path('/auth/password/forgot'),
  passwordReset: path('/auth/password/reset'),
  passwordChange: path('/auth/password/change'),
  verifyEmailRequest: path('/auth/verify-email/request'),
  verifyEmailConfirm: path('/auth/verify-email/confirm'),
  reactivateConfirm: path('/auth/reactivate/confirm'),
  sessions: path('/auth/sessions'),
  sessionById: (jti) => path(`/auth/sessions/${encodeURIComponent(jti)}`),
  deactivate: path('/users/me/deactivate'),
  oauthProviders: path('/auth/oauth/providers'),
  oauthStart: (provider) => path(`/auth/oauth/${encodeURIComponent(provider)}/start`),
  oauthCallback: (provider) => path(`/auth/oauth/${encodeURIComponent(provider)}/callback`),
  oauthLinkStart: (provider) => path(`/auth/oauth/${encodeURIComponent(provider)}/link/start`),
  oauthLink: (provider) => path(`/auth/oauth/${encodeURIComponent(provider)}/link`),
  identities: path('/users/me/identities'),
  catalog: (q) => {
    const search = new URLSearchParams({ limit: String(q.limit), offset: String(q.offset) })
    for (const key of ['q', 'tag', 'os_target', 'author', 'sort'] as const) {
      const value = q[key]
      if (value !== undefined) search.set(key, value)
    }
    return path(`/catalog?${search.toString()}`)
  },
  catalogEntry: (id) => path(`/catalog/${encodeURIComponent(id)}`),
  workspaceMachines: (workspaceId, q) => {
    const search = new URLSearchParams({ limit: String(q.limit), offset: String(q.offset) })
    for (const key of ['q', 'selector', 'status', 'playbook_id'] as const) {
      const value = q[key]
      if (value !== undefined) search.set(key, value)
    }
    return path(`/workspaces/${encodeURIComponent(workspaceId)}/machines?${search.toString()}`)
  },
  machine: (id) => path(`/machines/${encodeURIComponent(id)}`),
  machineMetrics: (id, range) =>
    path(
      `/machines/${encodeURIComponent(id)}/metrics?${new URLSearchParams({ range }).toString()}`,
    ),
  machineForecast: (id) => path(`/machines/${encodeURIComponent(id)}/forecast`),
  machineAvailability: (id) => path(`/machines/${encodeURIComponent(id)}/availability?days=30`),
  machineMetricsSummary: (id, range) =>
    path(
      `/machines/${encodeURIComponent(id)}/metrics/summary?${new URLSearchParams({ range }).toString()}`,
    ),
  fleetSparklines: (workspaceId, machineIds, metric) => {
    const search = new URLSearchParams({ workspace_id: workspaceId, metric })
    for (const id of machineIds) search.append('machine_ids', id)
    return path(`/fleet/metrics/sparklines?${search.toString()}`)
  },
  workspaceAlertRules: (workspaceId) =>
    path(`/workspaces/${encodeURIComponent(workspaceId)}/alert-rules`),
  alertRule: (id) => path(`/alert-rules/${encodeURIComponent(id)}`),
  alertRuleMute: (id) => path(`/alert-rules/${encodeURIComponent(id)}/mute`),
  workspaceAlerts: (workspaceId, state) =>
    path(
      `/workspaces/${encodeURIComponent(workspaceId)}/alerts${state === undefined ? '' : `?${new URLSearchParams({ state }).toString()}`}`,
    ),
  machineInventory: (id) => path(`/machines/${encodeURIComponent(id)}/inventory`),
  machineInspections: (id) => path(`/machines/${encodeURIComponent(id)}/inspections`),
  machineLive: (id) => path(`/machines/${encodeURIComponent(id)}/live`),
  machineLiveStream: (id) => path(`/machines/${encodeURIComponent(id)}/live/stream`),
  inspection: (jobId) => path(`/inspections/${encodeURIComponent(jobId)}`),
  machineRecommendations: (id, includeDismissed) =>
    path(
      `/machines/${encodeURIComponent(id)}/recommendations${includeDismissed ? '?include_dismissed=true' : ''}`,
    ),
  machineRecommendationDismiss: (id) =>
    path(`/machines/${encodeURIComponent(id)}/recommendations/dismiss`),
  machineRecommendationDraft: (id) =>
    path(`/machines/${encodeURIComponent(id)}/recommendations/draft`),
  recommendationSummary: (workspaceId) =>
    path(`/workspaces/${encodeURIComponent(workspaceId)}/recommendations/summary`),
  machineScan: (id) => path(`/machines/${encodeURIComponent(id)}/scan`),
  machineHealth: (id) => path(`/machines/${encodeURIComponent(id)}/health`),
  machineChanges: (id, q) => path(`/machines/${encodeURIComponent(id)}/changes${changeQuery(q)}`),
  workspaceChanges: (workspaceId, q) =>
    path(`/workspaces/${encodeURIComponent(workspaceId)}/changes${changeQuery(q)}`),
  workspaceChangesCalendar: (workspaceId, days) =>
    path(
      `/workspaces/${encodeURIComponent(workspaceId)}/changes/calendar?${new URLSearchParams({ days: String(days) }).toString()}`,
    ),
  workspaceHealth: (workspaceId) => path(`/workspaces/${encodeURIComponent(workspaceId)}/health`),
  fleetTopology: (workspaceId) =>
    path(`/workspaces/${encodeURIComponent(workspaceId)}/fleet/topology`),
  fleetTopologyRefresh: (workspaceId) =>
    path(`/workspaces/${encodeURIComponent(workspaceId)}/fleet/topology/refresh`),
  fleetConsistency: (workspaceId, label, value) => {
    const search = new URLSearchParams({ label })
    if (value !== undefined) search.set('value', value)
    return path(
      `/workspaces/${encodeURIComponent(workspaceId)}/fleet/consistency?${search.toString()}`,
    )
  },
  fleetSearch: (workspaceId, q) => {
    const search = new URLSearchParams({ q: q.q })
    if (q.kind !== undefined) search.set('kind', q.kind)
    if (q.version !== undefined) search.set('version', q.version)
    if (q.page !== undefined && q.page > 1) search.set('page', String(q.page))
    return path(`/workspaces/${encodeURIComponent(workspaceId)}/fleet/search?${search.toString()}`)
  },
  versionJobs: (id) => path(`/versions/${encodeURIComponent(id)}/jobs`),
  playbookJobs: (id, q) => path(`/playbooks/${encodeURIComponent(id)}/jobs?${jobQuery(q)}`),
  machineJobs: (id, q) => path(`/machines/${encodeURIComponent(id)}/jobs?${jobQuery(q)}`),
  job: (id) => path(`/jobs/${encodeURIComponent(id)}`),
  jobLog: (id) => path(`/jobs/${encodeURIComponent(id)}/log`),
  jobCancel: (id) => path(`/jobs/${encodeURIComponent(id)}/cancel`),
  workspaceAssistant: (workspaceId) =>
    path(`/workspaces/${encodeURIComponent(workspaceId)}/assistant`),
  assistantTranscribe: (workspaceId) =>
    path(`/assistant/transcribe?${new URLSearchParams({ workspace_id: workspaceId }).toString()}`),
  assistantSessions: (workspaceId, q) => {
    const base = `/workspaces/${encodeURIComponent(workspaceId)}/assistant/sessions`
    if (q === undefined) return path(base)
    const search = new URLSearchParams({ limit: String(q.limit) })
    if (q.before !== undefined) search.set('before', q.before)
    return path(`${base}?${search.toString()}`)
  },
  assistantSession: (id) => path(`/assistant/sessions/${encodeURIComponent(id)}`),
  assistantMessages: (id, q) => {
    const base = `/assistant/sessions/${encodeURIComponent(id)}/messages`
    if (q === undefined) return path(base)
    return path(
      `${base}?${new URLSearchParams({ after: String(q.after), limit: String(q.limit) }).toString()}`,
    )
  },
  assistantStream: (id, after) =>
    path(
      `/assistant/sessions/${encodeURIComponent(id)}/stream?${new URLSearchParams({ after: String(after) }).toString()}`,
    ),
  assistantStop: (id) => path(`/assistant/sessions/${encodeURIComponent(id)}/stop`),
  workspaceOperators: (id) => path(`/workspaces/${encodeURIComponent(id)}/operators`),
  workspaceOperatorsFrozen: (id) => path(`/workspaces/${encodeURIComponent(id)}/operators/frozen`),
  operator: (id) => path(`/operators/${encodeURIComponent(id)}`),
  operatorPause: (id) => path(`/operators/${encodeURIComponent(id)}/pause`),
  operatorResume: (id) => path(`/operators/${encodeURIComponent(id)}/resume`),
  operatorKeys: (id) => path(`/operators/${encodeURIComponent(id)}/keys`),
  operatorKey: (id, keyId) =>
    path(`/operators/${encodeURIComponent(id)}/keys/${encodeURIComponent(keyId)}`),
  operatorEvents: (id, q) =>
    path(`/operators/${encodeURIComponent(id)}/events?limit=${q.limit}&offset=${q.offset}`),
  capabilities: path('/capabilities'),
  workspaceChangeRequests: (id, q) => {
    const search = new URLSearchParams({ limit: String(q.limit), offset: String(q.offset) })
    if (q.state !== undefined) search.set('state', q.state)
    return path(`/workspaces/${encodeURIComponent(id)}/change-requests?${search.toString()}`)
  },
  changeRequest: (id) => path(`/change-requests/${encodeURIComponent(id)}`),
  changeRequestApprove: (id) => path(`/change-requests/${encodeURIComponent(id)}/approve`),
  changeRequestReject: (id) => path(`/change-requests/${encodeURIComponent(id)}/reject`),
  playbookListing: (id) => path(`/playbooks/${encodeURIComponent(id)}/listing`),
  identity: (provider) => path(`/users/me/identities/${encodeURIComponent(provider)}`),
  claimUsername: path('/users/me/username'),
  publicProfile: (username) => path(`/users/${encodeURIComponent(username)}`),
  playbooks: path('/playbooks'),
  playbookFork: path('/playbooks/fork'),
  playbookList: (q) => path(`/playbooks${pageQuery(q)}`),
  playbook: (id) => path(`/playbooks/${encodeURIComponent(id)}`),
  playbookMove: (id) => path(`/playbooks/${encodeURIComponent(id)}/move`),
  playbookDelete: (id) => path(`/playbooks/${encodeURIComponent(id)}/delete`),
  playbookAccess: (id) => path(`/playbooks/${encodeURIComponent(id)}/access`),
  playbookVersions: (id) => path(`/playbooks/${encodeURIComponent(id)}/versions`),
  playbookRestore: (id) => path(`/playbooks/${encodeURIComponent(id)}/restore`),
  playbookVersionList: (id, q) =>
    path(`/playbooks/${encodeURIComponent(id)}/versions${pageQuery(q)}`),
  playbookValidate: path('/playbooks/validate'),
  playbookGenerate: path('/playbooks/generate'),
  generation: (workspace) => path(scoped('/generation', workspace)),
  signingKey: path('/signing-key'),
  playbookTags: (id) => path(`/playbooks/${encodeURIComponent(id)}/tags`),
  playbookRuns: (id, limit) => path(`/playbooks/${encodeURIComponent(id)}/runs?limit=${limit}`),
  playbookStats: (id, days, zone) =>
    path(`/playbooks/${encodeURIComponent(id)}/stats?days=${days}&tz=${encodeURIComponent(zone)}`),
  playbookIpRules: (id) => path(`/playbooks/${encodeURIComponent(id)}/ip-rules`),
  playbookIpRule: (id, ruleId) =>
    path(`/playbooks/${encodeURIComponent(id)}/ip-rules/${encodeURIComponent(String(ruleId))}`),
  version: (id) => path(`/versions/${encodeURIComponent(id)}`),
  versionScript: (id) => path(`/versions/${encodeURIComponent(id)}/script`),
  versionAnalysis: (id) => path(`/versions/${encodeURIComponent(id)}/analysis`),
  versionTarget: (id, target) =>
    path(`/versions/${encodeURIComponent(id)}/targets/${encodeURIComponent(target)}`),
  versionExplain: (id) => path(`/versions/${encodeURIComponent(id)}/explain`),
  tags: (workspace) => path(scoped('/tags', workspace)),
  overview: (workspace) => path(scoped('/overview', workspace)),
  accessTokens: path('/users/me/tokens'),
  accessToken: (id) => path(`/users/me/tokens/${encodeURIComponent(String(id))}`),
  workspaces: path('/workspaces'),
  organizations: path('/organizations'),
  workspace: (id) => path(`/workspaces/${encodeURIComponent(id)}`),
  workspaceRestore: (id) => path(`/workspaces/${encodeURIComponent(id)}/restore`),
  workspaceMembers: (id) => path(`/workspaces/${encodeURIComponent(id)}/members`),
  workspaceMember: (id, userId) =>
    path(`/workspaces/${encodeURIComponent(id)}/members/${encodeURIComponent(String(userId))}`),
  workspaceInvitations: (id) => path(`/workspaces/${encodeURIComponent(id)}/invitations`),
  workspaceInvitation: (id, invitationId) =>
    path(
      `/workspaces/${encodeURIComponent(id)}/invitations/${encodeURIComponent(String(invitationId))}`,
    ),
  workspaceMachineTokens: (id) => path(`/workspaces/${encodeURIComponent(id)}/machine-tokens`),
  workspaceMachineToken: (id, tokenId) =>
    path(
      `/workspaces/${encodeURIComponent(id)}/machine-tokens/${encodeURIComponent(String(tokenId))}`,
    ),
  workspaceOnboardingToken: (id) =>
    path(`/workspaces/${encodeURIComponent(id)}/machine-tokens/onboarding`),
  playbookMachines: (id) => path(`/playbooks/${encodeURIComponent(id)}/machines`),
  playbookVulnerabilities: (id) => path(`/playbooks/${encodeURIComponent(id)}/vulnerabilities`),
  workspacePolicy: (id) => path(`/workspaces/${encodeURIComponent(id)}/policy`),
  workspaceIpRules: (id) => path(`/workspaces/${encodeURIComponent(id)}/ip-rules`),
  workspaceIpRule: (id, ruleId) =>
    path(`/workspaces/${encodeURIComponent(id)}/ip-rules/${encodeURIComponent(String(ruleId))}`),
  workspaceActivity: (id, q) =>
    path(`/workspaces/${encodeURIComponent(id)}/activity?limit=${q.limit}&offset=${q.offset}`),
  versionLimits: (id) => path(`/versions/${encodeURIComponent(id)}/limits`),
  versionHold: (id) => path(`/versions/${encodeURIComponent(id)}/hold`),
  versionRelease: (id) => path(`/versions/${encodeURIComponent(id)}/release`),
  versionApproval: (id) => path(`/versions/${encodeURIComponent(id)}/approval`),
  workspaceApprovals: (id) => path(`/workspaces/${encodeURIComponent(id)}/approvals`),
  workspaceChannels: (id) => path(`/workspaces/${encodeURIComponent(id)}/channels`),
  workspaceChannel: (id, channelId) =>
    path(`/workspaces/${encodeURIComponent(id)}/channels/${encodeURIComponent(String(channelId))}`),
  workspaceChannelTest: (id, channelId) =>
    path(
      `/workspaces/${encodeURIComponent(id)}/channels/${encodeURIComponent(String(channelId))}/test`,
    ),
  workspaceDeliveries: (id) => path(`/workspaces/${encodeURIComponent(id)}/deliveries?limit=50`),
  aiAssignments: (workspaceId) =>
    path(`/workspaces/${encodeURIComponent(workspaceId)}/ai/assignments`),
  aiAssignment: (workspaceId, purpose) =>
    path(
      `/workspaces/${encodeURIComponent(workspaceId)}/ai/assignments/${encodeURIComponent(purpose)}`,
    ),
  aiRoutes: (workspaceId) => path(`/workspaces/${encodeURIComponent(workspaceId)}/ai/routes`),
  aiBudget: (workspaceId) => path(`/workspaces/${encodeURIComponent(workspaceId)}/ai/budget`),
  aiUsage: (workspaceId, days) =>
    path(`/workspaces/${encodeURIComponent(workspaceId)}/ai/usage?days=${days}`),
  aiPersonLimit: (workspaceId) =>
    path(`/workspaces/${encodeURIComponent(workspaceId)}/ai/person-limit`),
  aiProviders: (workspaceId) => path(`/workspaces/${encodeURIComponent(workspaceId)}/ai/providers`),
  aiProvider: (workspaceId, providerId) =>
    path(
      `/workspaces/${encodeURIComponent(workspaceId)}/ai/providers/${encodeURIComponent(providerId)}`,
    ),
  aiProviderTest: (workspaceId, providerId) =>
    path(
      `/workspaces/${encodeURIComponent(workspaceId)}/ai/providers/${encodeURIComponent(providerId)}/test`,
    ),
  aiChatModels: (workspaceId) =>
    path(`/workspaces/${encodeURIComponent(workspaceId)}/ai/chat-models`),
  aiChatModel: (workspaceId, entryId) =>
    path(
      `/workspaces/${encodeURIComponent(workspaceId)}/ai/chat-models/${encodeURIComponent(entryId)}`,
    ),
  aiChatModelDefault: (workspaceId) =>
    path(`/workspaces/${encodeURIComponent(workspaceId)}/ai/chat-models/default`),
  aiCatalog: (workspaceId, providerId) =>
    path(
      `/workspaces/${encodeURIComponent(workspaceId)}/ai/catalog?${new URLSearchParams({ provider_id: providerId }).toString()}`,
    ),
  aiCatalogRefresh: (workspaceId, providerId) =>
    path(
      `/workspaces/${encodeURIComponent(workspaceId)}/ai/providers/${encodeURIComponent(providerId)}/catalog/refresh`,
    ),
  playbookMachineTimeline: (id, identity) =>
    path(
      `/playbooks/${encodeURIComponent(id)}/machines/timeline?${new URLSearchParams({ identity }).toString()}`,
    ),
  invitationInspect: path('/invitations/inspect'),
  invitationAccept: path('/invitations/accept'),
  organizationInvitationInspect: path('/organization-invitations/inspect'),
  organizationInvitationAccept: path('/organization-invitations/accept'),
  organizationMembers: (organizationId) =>
    path(`/organizations/${encodeURIComponent(organizationId)}/members`),
  authHandoff: path('/auth/handoff'),
  onboardingIntent: path('/users/me/onboarding-intent'),
}

export const originPaths: { installScript: ApiPath } = {
  installScript: path('/install.sh'),
}
