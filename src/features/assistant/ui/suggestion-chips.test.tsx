import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '@/shared/lib/test/render-with-providers'
import { session } from '../model/part-fixtures'
import type { Chat } from '../model/use-chat'
import { SuggestionChips } from './suggestion-chips'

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

function show(chat: Chat) {
  return renderWithProviders(
    <SuggestionChips items={['Show me the fleet']} chat={chat} workspaceId="w" />,
  )
}

describe('SuggestionChips', () => {
  it('sends the chip text exactly, with no page context', async () => {
    const chat = chatWith({})
    show(chat)
    await userEvent.click(screen.getByRole('button', { name: 'Show me the fleet' }))
    expect(chat.send).toHaveBeenCalledWith('Show me the fleet', null)
  })

  it('sends the page the person is on with the chip text', async () => {
    const chat = chatWith({})
    page.context = { destination: 'fleet', params: {} }
    show(chat)
    await userEvent.click(screen.getByRole('button', { name: 'Show me the fleet' }))
    expect(chat.send).toHaveBeenCalledWith('Show me the fleet', page.context)
    page.context = null
  })

  it.each([
    ['while the assistant is working', { working: true }],
    ['while a message is being sent', { sending: true }],
    ['when the chat has ended', { session: session({ state: 'ended' }) }],
  ])('is disabled %s', async (_name, overrides) => {
    const chat = chatWith(overrides)
    show(chat)
    const button = screen.getByRole('button', { name: 'Show me the fleet' })
    expect(button).toBeDisabled()
    await userEvent.click(button)
    expect(chat.send).not.toHaveBeenCalled()
  })
})
