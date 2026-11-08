import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '@/shared/i18n/messages/en.json'
import { ApiError } from '@/shared/lib/http/api-error'
import { postExplain } from '../api/explain-version'
import { getGenerationStatus } from '../api/generate'
import { getPlaybook } from '../api/get-playbook'
import type { ExplanationResponse } from '../api/types'
import { playbookResponse, stepResponse } from '../model/draft-fixtures'
import { __resetDraftStorageForTests } from '../model/draft-storage'
import { PlaybookView } from './playbook-view'

vi.mock('../api/get-playbook', () => ({ getPlaybook: vi.fn() }))
vi.mock('../api/generate', () => ({ getGenerationStatus: vi.fn(), postGenerate: vi.fn() }))
vi.mock('../api/explain-version', () => ({ postExplain: vi.fn() }))

const REQUEST = 'Explain this version in plain words'

const ANSWER: ExplanationResponse = {
  summary: 'Installs nginx and git.',
  steps: [{ index: 1, text: 'Installs git for cloning.' }],
  cautions: ['Step 1 opens port 80.'],
  cached: false,
  remaining: 4,
}

async function view(): Promise<void> {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <QueryClientProvider client={client}>
        <PlaybookView playbookId="pb-1" />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  )
  await screen.findByRole('list')
}

function stepItems(): HTMLElement[] {
  return screen.getAllByRole('listitem').filter((item) => item.closest('ol') !== null)
}

beforeEach(() => {
  localStorage.clear()
  __resetDraftStorageForTests()
  vi.mocked(getPlaybook).mockResolvedValue(
    playbookResponse(2, [
      stepResponse(0, { module: 'package', name: 'nginx', state: 'present' }),
      stepResponse(1, { module: 'package', name: 'git', state: 'present' }),
    ]),
  )
  vi.mocked(getGenerationStatus).mockResolvedValue({
    available: true,
    daily_limit: 5,
    used: 0,
    source: 'platform',
    model: 'gpt-4o-mini',
  })
})

afterEach(() => {
  vi.resetAllMocks()
})

describe('explaining the current version', () => {
  it('offers nothing when the server has no provider', async () => {
    vi.mocked(getGenerationStatus).mockResolvedValue({
      available: false,
      daily_limit: 5,
      used: 0,
      source: 'platform',
      model: 'gpt-4o-mini',
    })
    await view()

    await waitFor(() => expect(getGenerationStatus).toHaveBeenCalled())
    expect(screen.queryByRole('button', { name: REQUEST })).toBeNull()
  })

  it('asks only when clicked, then puts each sentence beside its own step', async () => {
    vi.mocked(postExplain).mockResolvedValue(ANSWER)
    await view()

    await screen.findByRole('button', { name: REQUEST })
    expect(postExplain).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: REQUEST }))

    await screen.findByText('Installs nginx and git.')
    expect(postExplain).toHaveBeenCalledExactlyOnceWith('v-2')
    expect(screen.getByText('Step 1 opens port 80.')).toBeInTheDocument()
    const [first, second] = stepItems()
    expect(first).not.toHaveTextContent('Installs git for cloning.')
    expect(second).toHaveTextContent('Installs git for cloning.')
  })

  it('says the allowance is spent and asks again on the next click', async () => {
    vi.mocked(postExplain)
      .mockRejectedValueOnce(
        new ApiError({ status: 429, code: 'too_many_requests', message: 'spent' }),
      )
      .mockResolvedValue(ANSWER)
    await view()

    await userEvent.click(await screen.findByRole('button', { name: REQUEST }))
    await screen.findByText("Today's generations are used up. Try again tomorrow.")
    await userEvent.click(screen.getByRole('button', { name: REQUEST }))

    await screen.findByText('Installs nginx and git.')
    expect(postExplain).toHaveBeenCalledTimes(2)
  })

  it('shows the explainer’s own reason for a refusal', async () => {
    vi.mocked(postExplain).mockRejectedValue(
      new ApiError({ status: 422, code: 'explanation_refused', message: 'Not that.' }),
    )
    await view()

    await userEvent.click(await screen.findByRole('button', { name: REQUEST }))

    await screen.findByText('The explainer declined: Not that.')
  })
})
