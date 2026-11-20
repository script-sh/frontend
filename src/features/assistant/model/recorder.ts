const WEBM_OPUS = 'audio/webm;codecs=opus'
const CHUNK_MS = 1000
const BITS_PER_SECOND = 32_000

export type Recording = {
  startedAt: number
  ended: Promise<void>
  stop: () => Promise<Blob>
  cancel: () => void
}

export function recordingMime(): string | null {
  if (typeof MediaRecorder === 'undefined') return null
  return MediaRecorder.isTypeSupported(WEBM_OPUS) ? WEBM_OPUS : null
}

export function canRecord(): boolean {
  if (typeof window === 'undefined' || !window.isSecureContext) return false
  if (typeof navigator.mediaDevices?.getUserMedia !== 'function') return false
  return recordingMime() !== null
}

function stopTracks(stream: MediaStream): void {
  for (const track of stream.getTracks()) track.stop()
}

export async function openRecording(mime: string): Promise<Recording> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
  })
  let recorder: MediaRecorder
  try {
    recorder = new MediaRecorder(stream, { mimeType: mime, audioBitsPerSecond: BITS_PER_SECOND })
  } catch (cause) {
    stopTracks(stream)
    throw cause
  }

  let chunks: Blob[] = []
  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) chunks.push(event.data)
  }
  const ended = new Promise<void>((resolve) => {
    for (const track of stream.getTracks()) track.addEventListener('ended', () => resolve())
  })
  recorder.start(CHUNK_MS)
  const startedAt = Date.now()

  const stop = (): Promise<Blob> =>
    new Promise<Blob>((resolve, reject) => {
      const finish = (): void => {
        stopTracks(stream)
        resolve(new Blob(chunks, { type: mime }))
      }
      if (recorder.state === 'inactive') {
        finish()
        return
      }
      recorder.onstop = finish
      recorder.onerror = () => {
        stopTracks(stream)
        reject(new Error('recorder_failed'))
      }
      recorder.stop()
    })

  const cancel = (): void => {
    recorder.ondataavailable = null
    recorder.onstop = null
    recorder.onerror = null
    if (recorder.state !== 'inactive') recorder.stop()
    stopTracks(stream)
    chunks = []
  }

  return { startedAt, ended, stop, cancel }
}
