import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import messages from '@/shared/i18n/messages/en.json'
import { getAccessTokens, postAccessToken } from '../api/access-tokens'
import { AccessTokensSection } from './access-tokens-section'

vi.mock('../api/access-tokens', () => ({
  getAccessTokens: vi.fn(),
  postAccessToken: vi.fn(),
  deleteAccessToken: vi.fn(),
}))

const SECRET = 'sspat_abcdefghijklmnopqrstuvwxyz0123456789ABCDEFG'
const LISTED = {
  id: 1,
  name: 'ci',
  prefix: SECRET.slice(0, 12),
  created_at: '2026-10-30T10:00:00Z',
  last_used_at: null,
  revoked_at: null,
}

function renderWithProviders(ui: ReactNode): void {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <QueryClientProvider client={client}>{ui}</QueryClientProvider>
    </NextIntlClientProvider>,
  )
}

afterEach(() => {
  vi.resetAllMocks()
})

describe('access tokens', () => {
  it('shows a new secret once, and after Done only its prefix remains', async () => {
    vi.mocked(getAccessTokens)
      .mockResolvedValueOnce({ items: [] })
      .mockResolvedValue({ items: [LISTED] })
    vi.mocked(postAccessToken).mockResolvedValue({ ...LISTED, token: SECRET })
    const user = userEvent.setup()
    renderWithProviders(<AccessTokensSection />)

    await user.type(await screen.findByLabelText('Token name'), 'ci')
    await user.click(screen.getByRole('button', { name: 'Create token' }))

    expect(await screen.findByText(SECRET)).toBeInTheDocument()
    expect(screen.getByLabelText('Token name')).toHaveValue('')

    await user.click(screen.getByRole('button', { name: 'Done' }))

    expect(screen.queryByText(SECRET)).toBeNull()
    expect(await screen.findByText(`${SECRET.slice(0, 12)}…`)).toBeInTheDocument()
  })

  it('explains the limit instead of a generic error', async () => {
    const { ApiError } = await import('@/shared/lib/http/api-error')
    vi.mocked(getAccessTokens).mockResolvedValue({ items: [] })
    vi.mocked(postAccessToken).mockRejectedValue(
      new ApiError({ status: 409, code: 'token_limit', message: '' }),
    )
    const user = userEvent.setup()
    renderWithProviders(<AccessTokensSection />)

    await user.type(await screen.findByLabelText('Token name'), 'one more')
    await user.click(screen.getByRole('button', { name: 'Create token' }))

    expect(await screen.findByText(/20 active tokens/)).toBeInTheDocument()
  })
})
