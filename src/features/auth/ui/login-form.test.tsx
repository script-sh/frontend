import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { SessionState } from '@/features/session'
import messages from '@/shared/i18n/messages/en.json'
import { ApiError } from '@/shared/lib/http/api-error'
import { postLogin } from '../api/login'
import { postMfaVerify } from '../api/mfa-verify'
import { completeAuthentication } from '../model/session-sync'
import { LoginForm } from './login-form'

const useSession = vi.fn<() => SessionState>()
const searchParams = new URLSearchParams()

vi.mock('@/features/session', () => ({ useSession: () => useSession() }))
vi.mock('../api/login', () => ({ postLogin: vi.fn() }))
vi.mock('../api/mfa-verify', () => ({ postMfaVerify: vi.fn() }))
vi.mock('../model/session-sync', () => ({ completeAuthentication: vi.fn() }))
vi.mock('@/shared/i18n/navigation', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => searchParams,
}))

const ADDRESS = 'someone@example.com'
const SESSION_ENDED = 'Your session has ended. Sign in again.'

function openLogin(session: SessionState) {
  useSession.mockReturnValue(session)
  return render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <QueryClientProvider client={new QueryClient()}>
        <LoginForm />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  )
}

afterEach(() => {
  searchParams.delete('notice')
  vi.mocked(postLogin).mockReset()
  vi.mocked(postMfaVerify).mockReset()
  vi.mocked(completeAuthentication).mockReset()
})

describe('the sign-in screen', () => {
  it('does not tell a visitor their session ended before it knows whether it did', () => {
    searchParams.set('notice', 'session-ended')

    openLogin({ status: 'unknown', user: null })

    expect(screen.queryByText(SESSION_ENDED)).toBeNull()
  })

  it('tells a visitor their session ended once it knows they are signed out', () => {
    searchParams.set('notice', 'session-ended')

    openLogin({ status: 'anonymous', user: null })

    expect(screen.getByText(SESSION_ENDED)).toBeInTheDocument()
  })

  it('names neither half of the credentials when sign-in is refused', async () => {
    vi.mocked(postLogin).mockRejectedValue(
      new ApiError({
        status: 401,
        code: 'invalid_credentials',
        message: 'Incorrect email or password.',
        fields: [],
        retryAfterSeconds: null,
      }),
    )
    openLogin({ status: 'anonymous', user: null })

    await userEvent.type(screen.getByLabelText('Email'), ADDRESS)
    await userEvent.type(screen.getByLabelText('Password'), 'not-the-password')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByText('Incorrect email or password.')).toBeInTheDocument()
    expect(screen.queryByText('That password is not correct.')).toBeNull()
    expect(screen.queryByText(/deactivat|no account|not registered/i)).toBeNull()
  })

  it('asks for the second factor instead of keeping a challenge as if it were a session', async () => {
    vi.mocked(postLogin).mockResolvedValue({
      mfa_required: true,
      mfa_token: 'tok',
      expires_in: 300,
    })
    vi.mocked(postMfaVerify).mockRejectedValue(
      new ApiError({
        status: 401,
        code: 'mfa_challenge_expired',
        message: 'This sign-in has expired.',
        fields: [],
        retryAfterSeconds: null,
      }),
    )
    openLogin({ status: 'anonymous', user: null })

    await userEvent.type(screen.getByLabelText('Email'), ADDRESS)
    await userEvent.type(screen.getByLabelText('Password'), 'the-password')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    await userEvent.type(await screen.findByLabelText('Code'), '123456')
    await userEvent.click(screen.getByRole('button', { name: 'Verify' }))

    expect(completeAuthentication).not.toHaveBeenCalled()
    expect(postMfaVerify).toHaveBeenCalledWith('tok', '123456')
    expect(await screen.findByLabelText('Password')).toBeInTheDocument()
    expect(screen.getByText(messages.errors.mfa_challenge_expired)).toBeInTheDocument()
  })
})
