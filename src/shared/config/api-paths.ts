export type ApiPath = string & { readonly __brand: 'ApiPath' }

const path = (value: string): ApiPath => value as ApiPath

const pageQuery = (q: {
  limit: number
  offset: number
  q?: string | undefined
  tag?: string | undefined
}): string => {
  const search = new URLSearchParams({ limit: String(q.limit), offset: String(q.offset) })
  if (q.q !== undefined) search.set('q', q.q)
  if (q.tag !== undefined) search.set('tag', q.tag)
  return `?${search.toString()}`
}

export const apiPaths: {
  checkEmail: ApiPath
  session: ApiPath
  register: ApiPath
  login: ApiPath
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
  publicProfile(username: string): ApiPath
  playbooks: ApiPath
  playbookList(q: {
    limit: number
    offset: number
    q?: string | undefined
    tag?: string | undefined
  }): ApiPath
  playbook(id: string): ApiPath
  playbookDelete(id: string): ApiPath
  playbookAccess(id: string): ApiPath
  playbookVersions(id: string): ApiPath
  playbookVersionList(id: string, q: { limit: number; offset: number }): ApiPath
  playbookValidate: ApiPath
  playbookGenerate: ApiPath
  generation: ApiPath
  playbookTags(id: string): ApiPath
  playbookRuns(id: string, limit: number): ApiPath
  playbookIpRules(id: string): ApiPath
  playbookIpRule(id: string, ruleId: number): ApiPath
  version(id: string): ApiPath
  versionScript(id: string): ApiPath
  versionAnalysis(id: string): ApiPath
  versionTarget(id: string, target: string): ApiPath
  versionExplain(id: string): ApiPath
  tags: ApiPath
  overview: ApiPath
  accessTokens: ApiPath
  accessToken(id: number): ApiPath
} = {
  checkEmail: path('/auth/check-email'),
  session: path('/auth/session'),
  register: path('/auth/register'),
  login: path('/auth/login'),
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
  publicProfile: (username) => path(`/users/${encodeURIComponent(username)}`),
  playbooks: path('/playbooks'),
  playbookList: (q) => path(`/playbooks${pageQuery(q)}`),
  playbook: (id) => path(`/playbooks/${encodeURIComponent(id)}`),
  playbookDelete: (id) => path(`/playbooks/${encodeURIComponent(id)}/delete`),
  playbookAccess: (id) => path(`/playbooks/${encodeURIComponent(id)}/access`),
  playbookVersions: (id) => path(`/playbooks/${encodeURIComponent(id)}/versions`),
  playbookVersionList: (id, q) =>
    path(`/playbooks/${encodeURIComponent(id)}/versions${pageQuery(q)}`),
  playbookValidate: path('/playbooks/validate'),
  playbookGenerate: path('/playbooks/generate'),
  generation: path('/generation'),
  playbookTags: (id) => path(`/playbooks/${encodeURIComponent(id)}/tags`),
  playbookRuns: (id, limit) => path(`/playbooks/${encodeURIComponent(id)}/runs?limit=${limit}`),
  playbookIpRules: (id) => path(`/playbooks/${encodeURIComponent(id)}/ip-rules`),
  playbookIpRule: (id, ruleId) =>
    path(`/playbooks/${encodeURIComponent(id)}/ip-rules/${encodeURIComponent(String(ruleId))}`),
  version: (id) => path(`/versions/${encodeURIComponent(id)}`),
  versionScript: (id) => path(`/versions/${encodeURIComponent(id)}/script`),
  versionAnalysis: (id) => path(`/versions/${encodeURIComponent(id)}/analysis`),
  versionTarget: (id, target) =>
    path(`/versions/${encodeURIComponent(id)}/targets/${encodeURIComponent(target)}`),
  versionExplain: (id) => path(`/versions/${encodeURIComponent(id)}/explain`),
  tags: path('/tags'),
  overview: path('/overview'),
  accessTokens: path('/users/me/tokens'),
  accessToken: (id) => path(`/users/me/tokens/${encodeURIComponent(String(id))}`),
}
