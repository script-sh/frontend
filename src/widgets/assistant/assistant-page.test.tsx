import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { playbookMessage, useChat } from '@/features/assistant'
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
  vi.mocked(apiJson).mockResolvedValue({
    enabled: true,
    usable: true,
    source: 'workspace',
    operator_id: 'operator',
    model: 'test',
    allowance: null,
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

describe('assistant playbook mode', () => {
  it('sends a prompt handed over from New playbook exactly once, with its targets', async () => {
    offerAssistantStart({ text: 'Nginx proxy', targets: ['alpine'] })
    const { unmount } = renderWithProviders(
      <StrictMode>
        <AssistantPage sessionId={null} mode="playbook" />
      </StrictMode>,
    )

    await vi.waitFor(() => expect(send).toHaveBeenCalled())
    const payload = playbookMessage('Nginx proxy', ['alpine'])
    expect(send).toHaveBeenCalledTimes(1)
    expect(send).toHaveBeenCalledWith(payload.text, payload.context)
    expect(peekAssistantStart()).toBeNull()
    unmount()

    renderWithProviders(<AssistantPage sessionId={null} mode="playbook" />)
    await screen.findByRole('textbox', { name: 'Message the assistant' })
    expect(send).toHaveBeenCalledTimes(1)
  })

  it('preserves the prompt when switching modes and sends with the selected targets', async () => {
    const user = userEvent.setup()
    renderWithProviders(<AssistantPage sessionId={null} />)
    const input = await screen.findByRole('textbox', { name: 'Message the assistant' })

    await user.type(input, 'Show offline machines')
    await user.click(screen.getByRole('button', { name: 'Mode: Chat' }))
    await user.click(screen.getByRole('menuitemradio', { name: 'Playbook' }))
    expect(input).toHaveValue('Show offline machines')
    expect(replace).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Target systems: Any Linux' }))
    await user.click(screen.getByRole('menuitemcheckbox', { name: 'Alpine' }))
    await user.keyboard('{Escape}')
    await user.click(input)
    await user.keyboard('{Enter}')
    const payload = playbookMessage('Show offline machines', ['ubuntu', 'debian'])
    expect(send).toHaveBeenCalledWith(payload.text, payload.context)
    act(() => vi.mocked(useChat).mock.calls.at(-1)?.[1]?.onCreated?.(session))
    expect(replace).toHaveBeenCalledWith('/assistant/chat-1?mode=playbook')
    const options = screen.getByRole('group', { name: 'Message options' })
    expect(input.compareDocumentPosition(options) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('sends Read independently of the playbook task', async () => {
    const user = userEvent.setup()
    vi.mocked(apiJson).mockResolvedValue({
      enabled: true,
      usable: true,
      source: 'workspace',
      operator_id: 'operator',
      model: 'test',
      allowance: null,
      access_modes: ['normal', 'read'],
    })
    renderWithProviders(<AssistantPage sessionId={null} mode="playbook" />)
    const input = await screen.findByRole('textbox', { name: 'Message the assistant' })
    await user.type(input, 'Review the playbook')
    await user.click(screen.getByRole('button', { name: 'Access: Normal' }))
    expect(screen.queryByRole('menuitemradio', { name: /^Auto/ })).toBeNull()
    await user.click(screen.getByRole('menuitemradio', { name: /^Read/ }))
    expect(input).toHaveValue('Review the playbook')
    expect(screen.getByRole('button', { name: 'Mode: Playbook' })).toBeVisible()
    await user.click(input)
    await user.keyboard('{Enter}')
    expect(send).toHaveBeenCalledWith(
      expect.stringContaining('Review the playbook'),
      expect.objectContaining({ destination: 'new_playbook' }),
      'read',
    )
  })

  it('sends an explicit Auto rule command without adding OS instructions', async () => {
    const user = userEvent.setup()
    vi.mocked(apiJson).mockResolvedValue({
      enabled: true,
      usable: true,
      source: 'workspace',
      operator_id: 'operator',
      model: 'test',
      allowance: null,
      access_modes: ['normal', 'read', 'auto'],
    })
    renderWithProviders(<AssistantPage sessionId={null} mode="playbook" />)
    const input = await screen.findByRole('textbox', { name: 'Message the assistant' })
    await user.click(screen.getByRole('button', { name: 'Access: Normal' }))
    await user.click(screen.getByRole('menuitemradio', { name: /^Auto/ }))
    await user.type(input, '/apply nginx-staging')
    await user.keyboard('{Enter}')
    expect(send).toHaveBeenCalledWith('/apply nginx-staging', null, 'auto')
  })

  it('restores the mode and target selection when the chat is reopened from the sidebar', async () => {
    const original = vi.mocked(useChat).getMockImplementation()
    const { text, context } = playbookMessage('Draft a playbook', ['debian'])
    vi.mocked(useChat).mockImplementation((...args) => {
      const base = original?.(...args)
      if (base === undefined) throw new Error('missing test chat')
      return {
        ...base,
        sessionId: session.id,
        session,
        parts: {
          cursor: 1,
          parts: [
            {
              seq: 1,
              turnId: null,
              role: 'person',
              agent: null,
              createdAt: null,
              kind: 'text',
              text,
              context,
              via: 'history',
              optimistic: false,
              answersSeq: null,
            },
          ],
        },
      }
    })

    renderWithProviders(<AssistantPage sessionId={session.id} />)

    expect(await screen.findByRole('button', { name: 'Mode: Playbook' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Target systems: Debian' })).toBeVisible()
    expect(await screen.findByText('Draft a playbook')).toBeVisible()
    expect(screen.queryByText(/OS targets:/)).not.toBeInTheDocument()
  })
})
