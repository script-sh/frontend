import { afterEach, describe, expect, it, vi } from 'vitest'
import { canRecord, openRecording, recordingMime } from './recorder'

class FakeRecorder {
  static supported = new Set<string>()
  static failConstruct = false
  static isTypeSupported(mime: string): boolean {
    return FakeRecorder.supported.has(mime)
  }
  state: 'inactive' | 'recording' = 'inactive'
  ondataavailable: ((event: { data: Blob }) => void) | null = null
  onstop: (() => void) | null = null
  onerror: (() => void) | null = null
  constructor() {
    if (FakeRecorder.failConstruct) throw new Error('refused')
  }
  start(): void {
    this.state = 'recording'
    this.ondataavailable?.({ data: new Blob(['chunk']) })
  }
  stop(): void {
    this.state = 'inactive'
    this.onstop?.()
  }
}

function fakeStream() {
  const tracks = [
    { stop: vi.fn(), addEventListener: vi.fn() },
    { stop: vi.fn(), addEventListener: vi.fn() },
  ]
  return { tracks, stream: { getTracks: () => tracks } }
}

function install(secure = true) {
  const { tracks, stream } = fakeStream()
  vi.stubGlobal('MediaRecorder', FakeRecorder)
  vi.stubGlobal('isSecureContext', secure)
  Object.defineProperty(window, 'isSecureContext', { value: secure, configurable: true })
  Object.defineProperty(navigator, 'mediaDevices', {
    value: { getUserMedia: vi.fn().mockResolvedValue(stream) },
    configurable: true,
  })
  return tracks
}

afterEach(() => {
  FakeRecorder.supported = new Set()
  FakeRecorder.failConstruct = false
  vi.unstubAllGlobals()
  Object.defineProperty(navigator, 'mediaDevices', { value: undefined, configurable: true })
})

describe('recordingMime', () => {
  it('is WebM/Opus when the browser records it, and null for any other format or no recorder', () => {
    vi.stubGlobal('MediaRecorder', FakeRecorder)
    FakeRecorder.supported = new Set(['audio/webm;codecs=opus'])
    expect(recordingMime()).toBe('audio/webm;codecs=opus')
    FakeRecorder.supported = new Set(['audio/mp4', 'audio/ogg;codecs=opus'])
    expect(recordingMime()).toBeNull()
    vi.stubGlobal('MediaRecorder', undefined)
    expect(recordingMime()).toBeNull()
  })
})

describe('canRecord', () => {
  it('needs a secure context, getUserMedia and a supported format - each one alone is not enough', () => {
    install()
    FakeRecorder.supported = new Set(['audio/webm;codecs=opus'])
    expect(canRecord()).toBe(true)

    FakeRecorder.supported = new Set()
    expect(canRecord()).toBe(false)

    FakeRecorder.supported = new Set(['audio/webm;codecs=opus'])
    Object.defineProperty(window, 'isSecureContext', { value: false, configurable: true })
    expect(canRecord()).toBe(false)

    Object.defineProperty(window, 'isSecureContext', { value: true, configurable: true })
    Object.defineProperty(navigator, 'mediaDevices', { value: undefined, configurable: true })
    expect(canRecord()).toBe(false)
  })
})

describe('openRecording', () => {
  it('stops every track when the recording is stopped, cancelled or the recorder cannot be built', async () => {
    const stopped = install()
    const first = await openRecording('audio/webm;codecs=opus')
    const clip = await first.stop()
    expect(clip.size).toBeGreaterThan(0)
    expect(clip.type).toBe('audio/webm;codecs=opus')
    for (const track of stopped) expect(track.stop).toHaveBeenCalledTimes(1)

    const cancelled = install()
    const second = await openRecording('audio/webm;codecs=opus')
    second.cancel()
    for (const track of cancelled) expect(track.stop).toHaveBeenCalledTimes(1)

    const refused = install()
    FakeRecorder.failConstruct = true
    await expect(openRecording('audio/webm;codecs=opus')).rejects.toThrow('refused')
    for (const track of refused) expect(track.stop).toHaveBeenCalledTimes(1)
  })
})
