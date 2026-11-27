import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { apiPaths } from '@/shared/config/api-paths'
import messages from '@/shared/i18n/messages/en.json'
import { apiJson } from '@/shared/lib/http/client'
import {
  getCapabilities,
  getOperators,
  getPlaybookChoices,
  type Operator,
  postOperator,
} from '../api/operators'
import { OperatorsTab } from './operators-tab'

vi.mock('../api/operators', async (original) => ({
  ...(await original<typeof import('../api/operators')>()),
  getOperators: vi.fn(),
  getCapabilities: vi.fn(),
  getPlaybookChoices: vi.fn(),
  postOperator: vi.fn(),
}))

vi.mock('@/shared/lib/http/client', async (original) => ({
  ...(await original<typeof import('@/shared/lib/http/client')>()),
  apiJson: vi.fn(),
}))

const ASSISTANT_ON = {
  enabled: true,
  operator_id: 'op-a',
  usable: true,
  source: 'platform' as const,
  model: 'm',
  allowance: null,
}

beforeEach(() => {
  vi.mocked(apiJson).mockResolvedValue(ASSISTANT_ON)
})

const SECRET = 'ssok_the-secret-that-must-not-linger'

function held(client: QueryClient): boolean {
  const queries = client
    .getQueryCache()
    .getAll()
    .map((query) => query.state.data)
  const mutations = client
    .getMutationCache()
    .getAll()
    .map((mutation) => mutation.state.data)
  return JSON.stringify([queries, mutations]).includes(SECRET)
}

async function createdOperator() {
  vi.mocked(getOperators).mockResolvedValue({ items: [], frozen: false })
  vi.mocked(getCapabilities).mockResolvedValue([])
  vi.mocked(getPlaybookChoices).mockResolvedValue({ items: [] })
  vi.mocked(postOperator).mockResolvedValue({
    secret: SECRET,
    operator: {
      id: 'op-1',
      kind: 'external',
      name: 'claude',
      state: 'active',
      risk_ceiling: 'read',
      capabilities: null,
      selector: null,
      playbook_ids: null,
      limits: {
        calls_per_minute: 60,
        max_machines: 20,
        open_change_requests: 5,
        checks_per_day: 50,
      },
      created_by: null,
      created_at: '2026-11-07T00:00:00Z',
      revoked_at: null,
      keys: [],
    },
  })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const view = render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <QueryClientProvider client={client}>
        <OperatorsTab workspaceId="ws-1" />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  )
  const user = userEvent.setup()
  await user.click(await screen.findByRole('button', { name: 'New operator' }))
  await user.type(screen.getByLabelText('Name'), 'claude')
  await user.click(screen.getByRole('button', { name: 'Create operator' }))
  await screen.findAllByText(SECRET)
  return { client, view, user }
}

async function tick(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
}

afterEach(() => {
  vi.resetAllMocks()
})

describe('a new operator key', () => {
  it('is gone from every cache once the panel is closed', async () => {
    const { client, user } = await createdOperator()

    await user.click(screen.getByRole('button', { name: 'I have saved it' }))
    await tick()

    expect(screen.queryByText(SECRET)).toBeNull()
    expect(held(client)).toBe(false)
  })

  it('is copyable whole while its panel is open, alone and inside the snippet', async () => {
    const { user } = await createdOperator()
    await tick()

    await user.click(screen.getByRole('button', { name: 'Copy the key' }))
    expect(await navigator.clipboard.readText()).toBe(SECRET)

    await user.click(screen.getByRole('button', { name: 'Copy the Claude Code command' }))
    expect(await navigator.clipboard.readText()).toContain(`Bearer ${SECRET}"`)
  })

  it('is gone from every cache when the page is left without closing the panel', async () => {
    const { client, view } = await createdOperator()

    view.unmount()
    await tick()

    expect(held(client)).toBe(false)
  })
})

function operatorOf(overrides: Partial<Operator>): Operator {
  return {
    id: 'op-x',
    kind: 'external',
    name: 'claude',
    state: 'active',
    risk_ceiling: 'read',
    capabilities: null,
    selector: null,
    playbook_ids: null,
    limits: { calls_per_minute: 60, max_machines: 20, open_change_requests: 5, checks_per_day: 50 },
    created_by: null,
    created_at: '2026-11-07T00:00:00Z',
    revoked_at: null,
    keys: [],
    ...overrides,
  }
}

function renderTab() {
  vi.mocked(getCapabilities).mockResolvedValue([])
  vi.mocked(getPlaybookChoices).mockResolvedValue({ items: [] })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <QueryClientProvider client={client}>
        <OperatorsTab workspaceId="ws-1" />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  )
}

describe('the assistant on the operators tab', () => {
  it('lists the live assistant first and a revoked one among the revoked', async () => {
    vi.mocked(getOperators).mockResolvedValue({
      frozen: false,
      items: [
        operatorOf({ id: 'a', name: 'alpha' }),
        operatorOf({ id: 'r', name: 'Assistant', kind: 'assistant', state: 'revoked' }),
        operatorOf({ id: 'b', name: 'Assistant', kind: 'assistant' }),
      ],
    })
    renderTab()

    await screen.findAllByText(/works in chats/)
    const links = screen.getAllByRole('link').map((link) => link.getAttribute('href'))

    expect(links).toEqual([
      expect.stringMatching(/operators\/b$/),
      expect.stringMatching(/operators\/a$/),
      expect.stringMatching(/operators\/r$/),
    ])
  })

  it('heads the list with Turn on when the assistant is off, and turns it on', async () => {
    vi.mocked(apiJson).mockResolvedValue({ ...ASSISTANT_ON, enabled: false })
    vi.mocked(getOperators).mockResolvedValue({ frozen: false, items: [] })
    renderTab()
    const user = userEvent.setup()

    await screen.findByText('The assistant is off')
    expect(screen.queryByText('No operators yet.')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Turn on' }))

    expect(apiJson).toHaveBeenCalledWith({
      path: apiPaths.workspaceAssistant('ws-1'),
      method: 'PUT',
      body: { enabled: true },
      auth: 'required',
    })
  })
})
