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

export const routes: {
  home(): Href
  login(q?: { next?: string; notice?: LoginNotice }): Href
  signup(): Href
  forgotPassword(): Href
  resetPassword(q: { token: string }): Href
  verifyEmail(q: { token: string }): Href
  reactivate(q: { token: string }): Href
  profile(username: string): Href
  settings(): Href
  settingsSecurity(): Href
} = {
  home: () => href('/'),
  login: (q) => withQuery('/login', { next: q?.next, notice: q?.notice }),
  signup: () => href('/signup'),
  forgotPassword: () => href('/forgot-password'),
  resetPassword: (q) => withQuery('/reset-password', { token: q.token }),
  verifyEmail: (q) => withQuery('/verify-email', { token: q.token }),
  reactivate: (q) => withQuery('/reactivate', { token: q.token }),
  profile: (username) => href(`/u/${encodeURIComponent(username)}`),
  settings: () => href('/settings'),
  settingsSecurity: () => href('/settings/security'),
}
