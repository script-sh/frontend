import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/shared/lib/http/api-error'
import { postTranscription } from '../api/assistant'
import { openRecording } from './recorder'
import { useDictation } from './use-dictation'

vi.mock('../api/assistant', () => ({ postTranscription: vi.fn() }))
vi.mock('./recorder', () => ({
  recordingMime: () => 'audio/webm;codecs=opus',
  openRecording: vi.fn(),
}))

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
)

function recording(lasted: number, clip: Blob = new Blob(['audio'], { type: 'audio/webm' })) {
  return {
    startedAt: Date.now() - lasted,
    ended: new Promise<void>(() => undefined),
    stop: vi.fn().mockResolvedValue(clip),
    cancel: vi.fn(),
  }
}

function mount(onText = vi.fn()) {
  const hook = renderHook(() => useDictation('w', { maxSeconds: 120, onText }), { wrapper })
  return { ...hook, onText }
}

async function startRecording(hook: ReturnType<typeof mount>, take = recording(3000)) {
  vi.mocked(openRecording).mockResolvedValue(take)
  await act(async () => hook.result.current.start())
  return take
}

const failure = (code: string, retryAfterSeconds: number | null = null) =>
  new ApiError({ status: 503, code, message: '', retryAfterSeconds })

beforeEach(() => {
  vi.mocked(postTranscription).mockReset()
  vi.mocked(openRecording).mockReset()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('useDictation', () => {
  it('uploads once when Stop and the automatic stop land together', async () => {
    vi.useFakeTimers()
    const hook = mount()
    vi.mocked(postTranscription).mockResolvedValue({ text: 'hi', seconds: 1 })
    const take = await startRecording(hook, recording(0))

    await act(async () => {
      vi.advanceTimersByTime(121_000)
      hook.result.current.stop()
      hook.result.current.stop()
    })

    expect(take.stop).toHaveBeenCalledTimes(1)
    expect(postTranscription).toHaveBeenCalledTimes(1)
    expect(hook.onText).toHaveBeenCalledWith('hi')
  })

  it('uploads nothing for a tap under half a second or a recording with no audio in it', async () => {
    const tap = mount()
    await startRecording(tap, recording(100))
    await act(async () => tap.result.current.stop())
    expect(tap.result.current.error?.code).toBe('too_short')

    const silent = mount()
    await startRecording(silent, recording(3000, new Blob([])))
    await act(async () => silent.result.current.stop())
    expect(silent.result.current.error?.code).toBe('too_short')

    expect(postTranscription).not.toHaveBeenCalled()
  })

  it('aborts an upload on unmount and never hands a late answer to the composer', async () => {
    let resolveLate: (value: { text: string; seconds: number }) => void = () => undefined
    let signal: AbortSignal | undefined
    vi.mocked(postTranscription).mockImplementation((_id, _clip, given) => {
      signal = given
      return new Promise((resolve) => {
        resolveLate = resolve
      })
    })
    const hook = mount()
    await startRecording(hook)
    await act(async () => hook.result.current.stop())
    expect(hook.result.current.phase).toBe('uploading')

    hook.unmount()
    expect(signal?.aborted).toBe(true)
    await act(async () => resolveLate({ text: 'late', seconds: 1 }))

    expect(hook.onText).not.toHaveBeenCalled()
  })

  it('releases the microphone on Cancel, on unmount, and when it opens after a Cancel', async () => {
    const cancelled = mount()
    const first = await startRecording(cancelled)
    act(() => cancelled.result.current.cancel())
    expect(first.cancel).toHaveBeenCalledTimes(1)
    expect(cancelled.result.current.phase).toBe('idle')
    expect(postTranscription).not.toHaveBeenCalled()

    const unmounted = mount()
    const second = await startRecording(unmounted)
    unmounted.unmount()
    expect(second.cancel).toHaveBeenCalledTimes(1)

    const early = mount()
    let open: (take: ReturnType<typeof recording>) => void = () => undefined
    vi.mocked(openRecording).mockReturnValue(
      new Promise((resolve) => {
        open = resolve
      }),
    )
    act(() => early.result.current.start())
    act(() => early.result.current.cancel())
    const third = recording(0)
    await act(async () => open(third))
    expect(third.cancel).toHaveBeenCalledTimes(1)
    expect(early.result.current.phase).toBe('idle')
  })

  it('keeps the clip after a retryable failure and re-posts the very same Blob', async () => {
    const clip = new Blob(['audio'], { type: 'audio/webm' })
    vi.mocked(postTranscription)
      .mockRejectedValueOnce(failure('ai_provider_down'))
      .mockResolvedValueOnce({ text: 'done', seconds: 2 })
    const hook = mount()
    await startRecording(hook, recording(3000, clip))
    await act(async () => hook.result.current.stop())

    expect(hook.result.current.phase).toBe('failed')
    expect(hook.result.current.retryable).toBe(true)
    await act(async () => hook.result.current.retry())

    expect(vi.mocked(postTranscription).mock.calls[0]?.[1]).toBe(clip)
    expect(vi.mocked(postTranscription).mock.calls[1]?.[1]).toBe(clip)
    expect(hook.onText).toHaveBeenCalledWith('done')
  })

  it('drops the clip on a client timeout and on any non-retryable code, so it is never billed twice', async () => {
    for (const code of ['client_timeout', 'audio_unreadable']) {
      vi.mocked(postTranscription).mockReset()
      vi.mocked(postTranscription).mockRejectedValue(
        code === 'client_timeout' ? new ApiError({ status: 0, code, message: '' }) : failure(code),
      )
      const hook = mount()
      await startRecording(hook)
      await act(async () => hook.result.current.stop())

      expect(hook.result.current.retryable, code).toBe(false)
      await act(async () => hook.result.current.retry())
      expect(postTranscription, code).toHaveBeenCalledTimes(1)
    }
  })

  it('inserts nothing for an empty transcript', async () => {
    vi.mocked(postTranscription).mockResolvedValue({ text: '', seconds: 1 })
    const hook = mount()
    await startRecording(hook)
    await act(async () => hook.result.current.stop())

    expect(hook.onText).not.toHaveBeenCalled()
    expect(hook.result.current.error?.code).toBe('nothing_heard')
  })

  it('discards a kept clip when Cancel is pressed after a failure', async () => {
    vi.mocked(postTranscription).mockRejectedValue(failure('dictation_busy'))
    const hook = mount()
    await startRecording(hook)
    await act(async () => hook.result.current.stop())
    act(() => hook.result.current.cancel())
    await act(async () => hook.result.current.retry())

    expect(postTranscription).toHaveBeenCalledTimes(1)
  })
})
