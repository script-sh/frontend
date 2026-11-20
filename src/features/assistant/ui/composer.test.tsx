import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/shared/lib/http/api-error'
import { renderWithProviders } from '@/shared/lib/test/render-with-providers'
import { session } from '../model/part-fixtures'
import type { Chat } from '../model/use-chat'
import { Composer } from './composer'

vi.mock('@/features/workspaces', () => ({
  useWorkspaceRole: () => 'owner',
  allows: () => true,
}))

const page = vi.hoisted(() => ({ context: null as { destination: string; params: object } | null }))

vi.mock('../model/use-page-context', () => ({ usePageContext: () => page.context }))

vi.mock('../model/use-assistant', () => ({
  useAssistantState: () => ({
    data: {
      enabled: true,
      operator_id: 'o',
      usable: true,
      source: 'platform',
      model: null,
      allowance: null,
    },
    isError: false,
  }),
  useAssistantSwitch: () => ({ mutate: vi.fn(), isPending: false }),
}))

function chatWith(overrides: Partial<Chat>): Chat {
  return {
    sessionId: session().id,
    session: session(),
    parts: { parts: [], cursor: 0 },
    working: false,
    stopping: false,
    loadState: 'ready',
    send: vi.fn().mockResolvedValue(true),
    stop: vi.fn(),
    sending: false,
    sendError: null,
    ...overrides,
  }
}

describe('Composer', () => {
  it('sends the page the person is on with the message', async () => {
    const user = userEvent.setup()
    const send = vi.fn().mockResolvedValue(true)
    page.context = { destination: 'playbook', params: { playbook_id: 'p' } }
    renderWithProviders(<Composer chat={chatWith({ send })} workspaceId="w" />)
    await user.type(screen.getByRole('textbox'), 'add a step{Enter}')
    expect(send).toHaveBeenCalledWith('add a step', page.context)
    page.context = null
  })

  it('keeps the typed text when the send fails and clears it when it succeeds', async () => {
    const user = userEvent.setup()
    const send = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true)
    renderWithProviders(<Composer chat={chatWith({ send })} workspaceId="w" />)
    const box = screen.getByRole('textbox')

    await user.type(box, 'restart nginx{Enter}')
    expect(send).toHaveBeenCalledWith('restart nginx', null)
    expect(box).toHaveValue('restart nginx')

    await user.keyboard('{Enter}')
    expect(send).toHaveBeenCalledTimes(2)
    expect(box).toHaveValue('')
  })

  it('does not send on Shift+Enter or for blank text', async () => {
    const user = userEvent.setup()
    const send = vi.fn().mockResolvedValue(true)
    renderWithProviders(<Composer chat={chatWith({ send })} workspaceId="w" />)
    const box = screen.getByRole('textbox')

    await user.type(box, '   {Enter}')
    await user.type(box, 'a{Shift>}{Enter}{/Shift}b')
    expect(send).not.toHaveBeenCalled()
    expect(box).toHaveValue('   a\nb')
  })

  it('blocks Send for the Retry-After of a 429 and says how long', () => {
    const error = new ApiError({
      status: 429,
      code: 'assistant_rate_limited',
      message: '',
      retryAfterSeconds: 7,
    })
    renderWithProviders(<Composer chat={chatWith({ sendError: error })} workspaceId="w" />)
    expect(screen.getByText('Too many messages - try again in 7 s')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Send' })).toHaveAttribute('aria-disabled', 'true')
  })

  it('shows Stop only while working, and Stopping once it was asked', () => {
    const { unmount } = renderWithProviders(<Composer chat={chatWith({})} workspaceId="w" />)
    expect(screen.queryByRole('button', { name: 'Stop' })).toBeNull()
    unmount()
    renderWithProviders(
      <Composer chat={chatWith({ working: true, stopping: true })} workspaceId="w" />,
    )
    expect(screen.getByRole('button', { name: 'Stopping…' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
  })

  it('keeps Send disabled for an empty or whitespace box and enables it on real text', async () => {
    const user = userEvent.setup()
    renderWithProviders(<Composer chat={chatWith({})} workspaceId="w" />)
    const send = screen.getByRole('button', { name: 'Send' })
    expect(send).toHaveAttribute('aria-disabled', 'true')
    await user.type(screen.getByRole('textbox'), '  \n ')
    expect(send).toHaveAttribute('aria-disabled', 'true')
    await user.type(screen.getByRole('textbox'), 'x')
    expect(send).toHaveAttribute('aria-disabled', 'false')
  })

  it('swaps Send for the microphone only when dictation is offered and the box is blank', async () => {
    const user = userEvent.setup()
    const onDictate = vi.fn()
    renderWithProviders(<Composer chat={chatWith({})} workspaceId="w" onDictate={onDictate} />)
    expect(screen.queryByRole('button', { name: 'Send' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Dictate a message' }))
    expect(onDictate).toHaveBeenCalledTimes(1)
    await user.type(screen.getByRole('textbox'), '  ')
    expect(screen.queryByRole('button', { name: 'Send' })).toBeNull()
    await user.type(screen.getByRole('textbox'), 'a')
    expect(screen.getByRole('button', { name: 'Send' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Dictate a message' })).toBeNull()
  })
})
