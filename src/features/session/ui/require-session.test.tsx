import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { SessionState } from '../model/use-session'
import { RequireSession } from './require-session'

const replace = vi.fn()
const useSession = vi.fn<() => SessionState>()

vi.mock('../model/use-session', () => ({ useSession: () => useSession() }))

vi.mock('@/shared/i18n/navigation', () => ({
  useRouter: () => ({ replace, push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/settings/security',
}))

const USER = {
  id: 1,
  email: 'someone@example.com',
  username: 'marat',
  email_verified_at: null,
  created_at: '2026-01-01T00:00:00Z',
  has_password: true,
  username_claimed: true,
}

function gated(session: SessionState): void {
  useSession.mockReturnValue(session)
  render(
    <RequireSession>
      <p>The gated page</p>
    </RequireSession>,
  )
}

afterEach(() => {
  replace.mockReset()
})

describe('a gated route', () => {
  it('waits while the session is still unknown instead of bouncing the cold load', () => {
    gated({ status: 'unknown', user: null })

    expect(screen.queryByText('The gated page')).toBeNull()
    expect(replace).not.toHaveBeenCalled()
  })

  it('sends an anonymous visitor to sign in, carrying where they were going', () => {
    gated({ status: 'anonymous', user: null })

    expect(screen.queryByText('The gated page')).toBeNull()
    expect(replace).toHaveBeenCalledWith('/login?next=%2Fsettings%2Fsecurity')
  })

  it('renders the page for a live session', () => {
    gated({ status: 'authenticated', user: USER })

    expect(screen.getByText('The gated page')).toBeInTheDocument()
    expect(replace).not.toHaveBeenCalled()
  })
})
