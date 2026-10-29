export type ApiPath = string & { readonly __brand: 'ApiPath' }

const path = (value: string): ApiPath => value as ApiPath

const pageQuery = (q: { limit: number; offset: number }): string =>
  `?${new URLSearchParams({ limit: String(q.limit), offset: String(q.offset) }).toString()}`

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
  playbookList(q: { limit: number; offset: number }): ApiPath
  playbook(id: string): ApiPath
  playbookDelete(id: string): ApiPath
  playbookAccess(id: string): ApiPath
  playbookVersions(id: string): ApiPath
  playbookVersionList(id: string, q: { limit: number; offset: number }): ApiPath
  version(id: string): ApiPath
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
  version: (id) => path(`/versions/${encodeURIComponent(id)}`),
}
