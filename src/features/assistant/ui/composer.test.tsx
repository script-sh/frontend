import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/shared/lib/http/api-error'
import { renderWithProviders } from '@/shared/lib/test/render-with-providers'
import { postTranscription } from '../api/assistant'
import { session } from '../model/part-fixtures'
import { canRecord, openRecording } from '../model/recorder'
import type { Chat } from '../model/use-chat'
import { Composer } from './composer'

vi.mock('@/features/workspaces', () => ({
  useWorkspaceRole: () => 'owner',
  allows: () => true,
}))

type DictationState = { usable: boolean; source: string; max_seconds: number; max_bytes: number }

const offer = vi.hoisted(() => ({ dictation: undefined as DictationState | undefined }))

vi.mock('../api/assistant', async (original) => ({
  ...(await original<typeof import('../api/assistant')>()),
  postTranscription: vi.fn(),
}))

vi.mock('../model/recorder', () => ({
  canRecord: vi.fn(),
  recordingMime: () => 'audio/webm;codecs=opus',
  openRecording: vi.fn(),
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
      dictation: offer.dictation,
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
    expect(screen.getByText('Too many messages — try again in 7 s')).toBeInTheDocument()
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
})

const usableDictation: DictationState = {
  usable: true,
  source: 'workspace',
  max_seconds: 120,
  max_bytes: 10_485_760,
}

function fakeRecording() {
  return {
    startedAt: Date.now() - 3000,
    ended: new Promise<void>(() => undefined),
    stop: vi.fn().mockResolvedValue(new Blob(['x'], { type: 'audio/webm' })),
    cancel: vi.fn(),
  }
}

describe('Composer dictation', () => {
  beforeEach(() => {
    offer.dictation = usableDictation
    vi.mocked(canRecord).mockReturnValue(true)
    vi.mocked(postTranscription).mockReset()
    vi.mocked(openRecording).mockReset()
  })

  it('shows the microphone only for a blank box with dictation usable and a recording browser', async () => {
    const user = userEvent.setup()
    const { unmount } = renderWithProviders(<Composer chat={chatWith({})} workspaceId="w" />)
    expect(screen.getByRole('button', { name: 'Dictate a message' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Send' })).toBeNull()
    await user.type(screen.getByRole('textbox'), 'a')
    expect(screen.getByRole('button', { name: 'Send' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Dictate a message' })).toBeNull()
    unmount()

    offer.dictation = { ...usableDictation, usable: false }
    const second = renderWithProviders(<Composer chat={chatWith({})} workspaceId="w" />)
    expect(screen.queryByRole('button', { name: 'Dictate a message' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Send' })).toBeInTheDocument()
    second.unmount()

    offer.dictation = undefined
    const third = renderWithProviders(<Composer chat={chatWith({})} workspaceId="w" />)
    expect(screen.queryByRole('button', { name: 'Dictate a message' })).toBeNull()
    third.unmount()

    offer.dictation = usableDictation
    vi.mocked(canRecord).mockReturnValue(false)
    renderWithProviders(<Composer chat={chatWith({})} workspaceId="w" />)
    expect(screen.queryByRole('button', { name: 'Dictate a message' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Send' })).toBeInTheDocument()
  })

  it('puts the transcript at the caret of text typed meanwhile, shows Send and never sends', async () => {
    const user = userEvent.setup()
    const send = vi.fn().mockResolvedValue(true)
    vi.mocked(openRecording).mockResolvedValue(fakeRecording())
    vi.mocked(postTranscription).mockResolvedValue({ text: 'restart nginx', seconds: 3 })
    renderWithProviders(<Composer chat={chatWith({ send })} workspaceId="w" />)
    const box = screen.getByRole('textbox') as HTMLTextAreaElement

    await user.click(screen.getByRole('button', { name: 'Dictate a message' }))
    await user.type(box, 'ab')
    box.setSelectionRange(1, 1)
    await user.click(await screen.findByRole('button', { name: 'Stop and transcribe' }))

    await screen.findByRole('button', { name: 'Send' })
    expect(box).toHaveValue('a restart nginx b')
    expect(box.selectionStart).toBe('a restart nginx'.length)
    expect(send).not.toHaveBeenCalled()
  })

  it('keeps the button on Stop and ignores Enter while recording, whatever the box holds', async () => {
    const user = userEvent.setup()
    const send = vi.fn().mockResolvedValue(true)
    vi.mocked(openRecording).mockResolvedValue(fakeRecording())
    renderWithProviders(<Composer chat={chatWith({ send })} workspaceId="w" />)

    await user.click(screen.getByRole('button', { name: 'Dictate a message' }))
    await screen.findByRole('button', { name: 'Stop and transcribe' })
    await user.type(screen.getByRole('textbox'), 'half a thought{Enter}')

    expect(send).not.toHaveBeenCalled()
    expect(screen.queryByRole('button', { name: 'Send' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Stop and transcribe' })).toBeInTheDocument()
  })

  it('cancels the recording on Escape and uploads nothing', async () => {
    const user = userEvent.setup()
    const recording = fakeRecording()
    vi.mocked(openRecording).mockResolvedValue(recording)
    renderWithProviders(<Composer chat={chatWith({})} workspaceId="w" />)

    await user.click(screen.getByRole('button', { name: 'Dictate a message' }))
    await screen.findByRole('button', { name: 'Stop and transcribe' })
    await act(async () => {
      await user.keyboard('{Escape}')
    })

    expect(recording.cancel).toHaveBeenCalledTimes(1)
    expect(postTranscription).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Dictate a message' })).toBeInTheDocument()
  })
})
