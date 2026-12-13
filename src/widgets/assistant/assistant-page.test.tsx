import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useChat } from '@/features/assistant'
import { offerAssistantStart, peekAssistantStart } from '@/shared/lib/assistant-handoff'
import { apiJson } from '@/shared/lib/http/client'
import { renderWithProviders } from '@/shared/lib/test/render-with-providers'
import { AssistantPage } from './assistant-page'

const replace = vi.hoisted(() => vi.fn())
const send = vi.hoisted(() => vi.fn().mockResolvedValue(true))
const switchWorkspace = vi.hoisted(() => vi.fn())

vi.mock('@/features/assistant', async (original) => ({
  ...(await original<typeof import('@/features/assistant')>()),
  useChat: vi.fn(),
}))
vi.mock('@/features/workspaces', async (original) => ({
  ...(await original<typeof import('@/features/workspaces')>()),
  useCurrentWorkspace: () => ({ current: { id: 'w' }, workspaces: [{ id: 'w' }] }),
  useSwitchWorkspace: () => switchWorkspace,
  useWorkspaceRole: () => 'owner',
}))
vi.mock('@/shared/i18n/navigation', async (original) => ({
  ...(await original<typeof import('@/shared/i18n/navigation')>()),
  useRouter: () => ({ replace }),
  usePathname: () => '/assistant/playbook',
  useSearchParams: () => new URLSearchParams(),
}))
vi.mock('@/shared/lib/http/client', async (original) => ({
  ...(await original<typeof import('@/shared/lib/http/client')>()),
  apiJson: vi.fn(),
}))

const session = {
  id: 'chat-1',
  workspace_id: 'w',
  title: 'Check the fleet',
  state: 'active' as const,
  pause_reason: null,
  spent_usd: '0',
  created_at: '',
  last_activity_at: '',
}

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
  vi.mocked(apiJson).mockResolvedValue({
    enabled: true,
    usable: true,
    source: 'workspace',
    operator_id: 'operator',
    model: 'test',
    allowance: null,
    modes: ['ask', 'playbook', 'normal'],
  })
  vi.mocked(useChat).mockReturnValue({
    sessionId: null,
    session: undefined,
    parts: undefined,
    working: false,
    stopping: false,
    loadState: 'ready',
    send,
    stop: vi.fn(),
    sending: false,
    sendError: null,
  })
})

function personPart(mode: 'ask' | 'playbook' | 'normal', targets: string[] | null) {
  return {
    seq: 1,
    turnId: null,
    role: 'person' as const,
    agent: null,
    createdAt: null,
    kind: 'text' as const,
    text: 'Draft a playbook',
    context: null,
    mode,
    targets,
    model: null,
    effort: null,
    via: 'history' as const,
    optimistic: false,
    answersSeq: null,
  }
}

describe('assistant modes', () => {
  it('sends a prompt handed over from New playbook exactly once, in Playbook with its targets', async () => {
    offerAssistantStart({ text: 'Nginx proxy', targets: ['alpine'] })
    const { unmount } = renderWithProviders(
      <StrictMode>
        <AssistantPage sessionId={null} mode="playbook" />
      </StrictMode>,
    )

    await vi.waitFor(() => expect(send).toHaveBeenCalled())
    expect(send).toHaveBeenCalledTimes(1)
    expect(send).toHaveBeenCalledWith('Nginx proxy', null, {
      mode: 'playbook',
      targets: ['alpine'],
    })
    expect(peekAssistantStart()).toBeNull()
    unmount()

    renderWithProviders(<AssistantPage sessionId={null} mode="playbook" />)
    await screen.findByRole('textbox', { name: 'Message the assistant' })
    expect(send).toHaveBeenCalledTimes(1)
  })

  it('keeps the text across a mode switch and sends targets only in Playbook', async () => {
    const user = userEvent.setup()
    renderWithProviders(<AssistantPage sessionId={null} />)
    const input = await screen.findByRole('textbox', { name: 'Message the assistant' })

    await user.type(input, 'Show offline machines')
    await user.click(await screen.findByRole('button', { name: 'Mode: Normal' }))
    await user.click(screen.getByRole('menuitemradio', { name: /^Playbook/ }))
    expect(input).toHaveValue('Show offline machines')
    expect(replace).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Target systems: Any Linux' }))
    await user.click(screen.getByRole('menuitemcheckbox', { name: 'Alpine' }))
    await user.keyboard('{Escape}')
    await user.click(screen.getByRole('button', { name: 'Mode: Playbook' }))
    await user.click(screen.getByRole('menuitemradio', { name: /^Ask/ }))
    expect(screen.queryByRole('button', { name: /^Target systems/ })).toBeNull()
    await user.click(input)
    await user.keyboard('{Enter}')
    expect(send).toHaveBeenCalledWith('Show offline machines', null, { mode: 'ask' })
    const options = screen.getByRole('group', { name: 'Message options' })
    expect(input.compareDocumentPosition(options) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('offers only the modes the status lists and falls back to Normal from one it does not', async () => {
    const user = userEvent.setup()
    vi.mocked(apiJson).mockResolvedValue({
      enabled: true,
      usable: true,
      source: 'workspace',
      operator_id: 'operator',
      model: 'test',
      allowance: null,
      modes: ['ask', 'normal'],
    })
    renderWithProviders(<AssistantPage sessionId={null} mode="playbook" />)
    const input = await screen.findByRole('textbox', { name: 'Message the assistant' })
    await user.click(await screen.findByRole('button', { name: 'Mode: Normal' }))
    expect(screen.queryByRole('menuitemradio', { name: /^Playbook/ })).toBeNull()
    await user.keyboard('{Escape}')
    await user.type(input, 'Review the playbook')
    await user.keyboard('{Enter}')
    expect(send).toHaveBeenCalledWith('Review the playbook', null, { mode: 'normal' })
  })

  it('restores the mode and targets of the last message when the chat is reopened', async () => {
    const original = vi.mocked(useChat).getMockImplementation()
    vi.mocked(useChat).mockImplementation((...args) => {
      const base = original?.(...args)
      if (base === undefined) throw new Error('missing test chat')
      return {
        ...base,
        sessionId: session.id,
        session,
        parts: { cursor: 1, parts: [personPart('playbook', ['debian'])] },
      }
    })

    renderWithProviders(<AssistantPage sessionId={session.id} />)

    expect(await screen.findByRole('button', { name: 'Mode: Playbook' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Target systems: Debian' })).toBeVisible()
    expect(await screen.findByText('Draft a playbook')).toBeVisible()
  })

  it('sends the picked model and effort, and never a stored model the status no longer offers', async () => {
    const user = userEvent.setup()
    const platform = {
      id: 'platform-entry',
      source: 'platform',
      provider_id: null,
      provider_name: null,
      provider_kind: null,
      model: null,
      name: null,
      label: null,
      is_default: true,
      efforts: [],
      context_window: null,
      input_usd_per_mtok: null,
      output_usd_per_mtok: null,
      price_known: true,
      usable: true,
      unavailable_reason: null,
    }
    const sonnet = {
      ...platform,
      id: 'sonnet-entry',
      source: 'workspace',
      provider_id: 'p1',
      provider_name: 'Anthropic',
      provider_kind: 'anthropic',
      model: 'claude-sonnet',
      name: 'Claude Sonnet',
      is_default: false,
      efforts: ['low', 'medium', 'high'],
      input_usd_per_mtok: '3',
      output_usd_per_mtok: '15',
    }
    const statusWith = (models: unknown[]) => ({
      enabled: true,
      usable: true,
      source: 'workspace',
      operator_id: 'operator',
      model: 'test',
      allowance: null,
      modes: ['ask', 'playbook', 'normal'],
      models,
      default_model: 'platform-entry',
    })
    vi.mocked(apiJson).mockResolvedValue(statusWith([platform, sonnet]))
    const { unmount } = renderWithProviders(<AssistantPage sessionId={null} />)
    const input = await screen.findByRole('textbox', { name: 'Message the assistant' })

    expect(screen.queryByRole('button', { name: /^Effort/ })).toBeNull()
    await user.click(await screen.findByRole('button', { name: 'Model: script.sh model' }))
    await user.click(screen.getByRole('menuitemradio', { name: /Claude Sonnet/ }))
    await user.click(screen.getByRole('button', { name: 'Effort: Default' }))
    await user.click(screen.getByRole('menuitemradio', { name: 'High' }))
    await user.type(input, 'Plan the upgrade')
    await user.keyboard('{Enter}')
    expect(send).toHaveBeenLastCalledWith('Plan the upgrade', null, {
      mode: 'normal',
      model: { provider_id: 'p1', id: 'claude-sonnet' },
      effort: 'high',
    })
    unmount()

    vi.mocked(apiJson).mockResolvedValue(statusWith([platform]))
    renderWithProviders(<AssistantPage sessionId={null} />)
    const again = await screen.findByRole('textbox', { name: 'Message the assistant' })
    await screen.findByText('script.sh model')
    await user.type(again, 'Plan it again')
    await user.keyboard('{Enter}')
    expect(send).toHaveBeenLastCalledWith('Plan it again', null, { mode: 'normal' })
  })
})
