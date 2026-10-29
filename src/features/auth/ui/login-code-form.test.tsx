import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SessionState } from '@/features/session'
import messages from '@/shared/i18n/messages/en.json'
import { ApiError } from '@/shared/lib/http/api-error'
import { postLoginCodeRequest, postLoginCodeVerify } from '../api/login-code'
import { normalizeLoginCode } from '../model/login-code'
import { LoginCodeForm } from './login-code-form'

vi.mock('@/features/session', () => ({
  useSession: (): SessionState => ({ status: 'anonymous', user: null }),
}))
vi.mock('../api/login-code', () => ({
  postLoginCodeRequest: vi.fn(),
  postLoginCodeVerify: vi.fn(),
}))
vi.mock('@/shared/i18n/navigation', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}))

const ADDRESS = 'someone@example.com'

function user() {
  return userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
}

async function reachCodeStep() {
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <QueryClientProvider client={new QueryClient()}>
        <LoginCodeForm />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  )
  await user().type(screen.getByLabelText('Email'), ADDRESS)
  await user().click(screen.getByRole('button', { name: 'Email me a code' }))
  return screen.findByLabelText('Six-digit code')
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  vi.mocked(postLoginCodeRequest).mockResolvedValue(undefined)
})

afterEach(() => {
  vi.useRealTimers()
  vi.mocked(postLoginCodeRequest).mockReset()
  vi.mocked(postLoginCodeVerify).mockReset()
})

describe('normalizing what was typed or pasted', () => {
  it.each([
    ['123 456', '123456'],
    ['123-456', '123456'],
    ['1234567', '123456'],
    ['١٢٣٤٥٦', ''],
  ])('%s becomes %s', (raw, expected) => {
    expect(normalizeLoginCode(raw)).toBe(expected)
  })
})

describe('the code step', () => {
  it('sends nothing until six digits are in, because a failure counts against the shared backoff', async () => {
    const field = await reachCodeStep()

    await user().type(field, '12345')
    await user().keyboard('{Enter}')

    expect(screen.getByRole('button', { name: 'Sign in' })).toHaveAttribute('aria-disabled', 'true')
    expect(postLoginCodeVerify).not.toHaveBeenCalled()
  })

  it('holds the resend button for a minute, then lets it send again', async () => {
    await reachCodeStep()
    expect(screen.getByRole('button', { name: /Send a new code in 60 seconds/ })).toHaveAttribute(
      'aria-disabled',
      'true',
    )

    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000)
    })
    await user().click(screen.getByRole('button', { name: 'Send a new code' }))

    expect(postLoginCodeRequest).toHaveBeenCalledTimes(2)
    expect(postLoginCodeRequest).toHaveBeenLastCalledWith(ADDRESS)
  })

  it('frees the resend button by the clock, not by counting ticks a frozen tab never ran', async () => {
    await reachCodeStep()

    vi.setSystemTime(Date.now() + 120_000)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1_000)
    })

    expect(screen.getByRole('button', { name: 'Send a new code' })).not.toHaveAttribute(
      'aria-disabled',
    )
  })

  it('names the code, not the password, when the code is refused', async () => {
    vi.mocked(postLoginCodeVerify).mockRejectedValue(
      new ApiError({ status: 401, code: 'invalid_credentials', message: 'x', fields: [] }),
    )
    const field = await reachCodeStep()

    await user().type(field, '123456')
    await user().click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByText(/After five wrong tries it stops working/)).toBeInTheDocument()
    expect(screen.queryByText('Incorrect email or password.')).toBeNull()
  })
})
