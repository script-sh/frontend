import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { StrictMode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import messages from '@/shared/i18n/messages/en.json'
import { postOAuthCallback, postOAuthLink } from '../api/oauth'
import { parsePendingOAuth, rememberOAuth } from '../model/oauth-return'
import { OAuthReturn } from './oauth-return'

const replace = vi.fn()
let query = new URLSearchParams()

vi.mock('../api/oauth', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  postOAuthCallback: vi.fn(),
  postOAuthLink: vi.fn(),
}))
vi.mock('../model/session-sync', () => ({ completeAuthentication: vi.fn() }))
vi.mock('@/shared/i18n/navigation', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  useRouter: () => ({ replace, push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => query,
}))

function arrive(search: string) {
  query = new URLSearchParams(search)
  render(
    <StrictMode>
      <NextIntlClientProvider locale="en" messages={messages}>
        <QueryClientProvider client={new QueryClient()}>
          <OAuthReturn provider="github" />
        </QueryClientProvider>
      </NextIntlClientProvider>
    </StrictMode>,
  )
}

afterEach(() => {
  replace.mockReset()
  vi.mocked(postOAuthCallback).mockReset()
  vi.mocked(postOAuthLink).mockReset()
  window.sessionStorage.clear()
})

describe('coming back from the provider', () => {
  it('spends the code once, because a second post finds the state already used', async () => {
    rememberOAuth({ provider: 'github', intent: 'sign_in', next: null })
    vi.mocked(postOAuthCallback).mockResolvedValue({ access_token: 't', expires_in: 900 })

    arrive('?code=c&state=s')

    await waitFor(() => expect(replace).toHaveBeenCalled())
    expect(postOAuthCallback).toHaveBeenCalledTimes(1)
    expect(postOAuthLink).not.toHaveBeenCalled()
  })

  it('finishes a link started from settings as a link, never as a sign-in', async () => {
    rememberOAuth({ provider: 'github', intent: 'link', next: null })
    vi.mocked(postOAuthLink).mockResolvedValue({
      provider: 'github',
      login: 'octocat',
      created_at: '2026-10-31T00:00:00Z',
    })

    arrive('?code=c&state=s')

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/settings'))
    expect(postOAuthCallback).not.toHaveBeenCalled()
  })

  it('posts nothing when this browser did not start the sign-in', async () => {
    arrive('?code=c&state=s')

    expect(await screen.findByText(/started in another browser/)).toBeInTheDocument()
    expect(postOAuthCallback).not.toHaveBeenCalled()
  })
})

describe('what the page remembered before leaving', () => {
  it.each([
    ['another provider', JSON.stringify({ provider: 'google', intent: 'sign_in', next: null })],
    ['an unknown intent', JSON.stringify({ provider: 'github', intent: 'admin', next: null })],
    ['not JSON', '{'],
  ])('is ignored when it names %s', (_, raw) => {
    expect(parsePendingOAuth(raw, 'github')).toBeNull()
  })

  it('drops a next that leaves the site', () => {
    const raw = JSON.stringify({ provider: 'github', intent: 'sign_in', next: '//evil.example' })

    expect(parsePendingOAuth(raw, 'github')?.next).toBeNull()
  })
})
