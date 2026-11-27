import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { apiPaths } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'
import { renderWithProviders } from '@/shared/lib/test/render-with-providers'
import {
  getCapabilities,
  getOperatorEvents,
  getOperators,
  getPlaybookChoices,
  type Operator,
  revokeOperator,
} from '../api/operators'
import { OperatorPage } from './operator-page'

const push = vi.fn()

vi.mock('@/shared/i18n/navigation', async (original) => ({
  ...(await original<typeof import('@/shared/i18n/navigation')>()),
  useRouter: () => ({ push }),
}))
vi.mock('@/shared/lib/http/client', async (original) => ({
  ...(await original<typeof import('@/shared/lib/http/client')>()),
  apiJson: vi.fn(),
}))
vi.mock('../api/operators', async (original) => ({
  ...(await original<typeof import('../api/operators')>()),
  getOperators: vi.fn(),
  getCapabilities: vi.fn(),
  getPlaybookChoices: vi.fn(),
  getOperatorEvents: vi.fn(),
  revokeOperator: vi.fn(),
}))

function operatorOf(overrides: Partial<Operator>): Operator {
  return {
    id: 'op-1',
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

function show(operator: Operator) {
  vi.mocked(getOperators).mockResolvedValue({ frozen: false, items: [operator] })
  renderWithProviders(<OperatorPage workspaceId="ws-1" operatorId={operator.id} />)
}

beforeEach(() => {
  vi.mocked(getCapabilities).mockResolvedValue([])
  vi.mocked(getPlaybookChoices).mockResolvedValue({ items: [] })
  vi.mocked(getOperatorEvents).mockResolvedValue({ items: [], total: 0, chats: [] })
  vi.mocked(apiJson).mockResolvedValue({
    enabled: true,
    operator_id: 'op-1',
    usable: true,
    source: 'platform',
    model: null,
    allowance: null,
  })
})

afterEach(() => {
  vi.resetAllMocks()
})

describe('the assistant operator page', () => {
  it('has a name that is a heading only, no keys, and Turn off in place of Revoke', async () => {
    show(operatorOf({ kind: 'assistant', name: 'Assistant' }))

    await screen.findByRole('heading', { name: 'Assistant', level: 1 })

    expect(screen.queryByLabelText('Name')).toBeNull()
    expect(screen.queryByRole('heading', { name: 'Keys' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Revoke' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Turn off the assistant' })).toBeTruthy()
  })

  it('keeps all of that for an external operator', async () => {
    show(operatorOf({}))

    await screen.findByRole('heading', { name: 'claude', level: 1 })

    expect(screen.getByLabelText('Name')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Keys' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Revoke' })).toBeTruthy()
  })

  it('turns the assistant off through the workspace switch, never by revoking the operator', async () => {
    vi.mocked(apiJson).mockResolvedValue({
      enabled: false,
      operator_id: null,
      usable: false,
      source: 'platform',
      model: null,
      allowance: null,
    })
    show(operatorOf({ kind: 'assistant', name: 'Assistant' }))
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Turn off the assistant' }))
    await user.click(
      screen.getAllByRole('button', { name: 'Turn off the assistant' }).at(-1) as HTMLElement,
    )

    await vi.waitFor(() => expect(push).toHaveBeenCalled())
    expect(apiJson).toHaveBeenCalledWith({
      path: apiPaths.workspaceAssistant('ws-1'),
      method: 'PUT',
      body: { enabled: false },
      auth: 'required',
    })
    expect(revokeOperator).not.toHaveBeenCalled()
  })
})
