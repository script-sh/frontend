import {
  DRAFT_DEBOUNCE_MS,
  DRAFT_DEFERRED_SUFFIX,
  DRAFT_KEY_PREFIX,
  DRAFT_MAX_AGE_MS,
} from '@/shared/config/constants'
import type { OsTargetValue, StepContextJson } from '../api/types'
import { draftEnvelopeSchema } from './schemas'
import type { StepPayloadDraft } from './step-draft'

export type DraftSlot = 'active' | 'deferred'
export type WriteResult = { stored: boolean }

export type DraftEnvelope = {
  schema: 1
  playbookId: string
  baseVersionNumber: number | null
  savedAt: number
  title: string | null
  targets: OsTargetValue[]
  steps: Array<{
    payload: StepPayloadDraft
    context: StepContextJson | null
    hashId: string | null
  }>
}

type PendingWrite = {
  envelope: DraftEnvelope
  onResult: (result: WriteResult) => void
  timer: ReturnType<typeof setTimeout>
}

const pendingWrites = new Map<string, PendingWrite>()

let availability: boolean | null = null

function keyFor(playbookId: string, slot: DraftSlot): string {
  return slot === 'active'
    ? `${DRAFT_KEY_PREFIX}${playbookId}`
    : `${DRAFT_KEY_PREFIX}${playbookId}${DRAFT_DEFERRED_SUFFIX}`
}

function removeKey(key: string): void {
  try {
    localStorage.removeItem(key)
  } catch {
    return
  }
}

function parseEnvelope(raw: string | null): DraftEnvelope | null {
  if (raw === null) return null
  try {
    const parsed = draftEnvelopeSchema.safeParse(JSON.parse(raw))
    if (!parsed.success) return null
    const { osTarget, targets, ...rest } = parsed.data
    const kept = targets ?? (osTarget ? [osTarget] : [])
    return { ...rest, targets: kept } as DraftEnvelope
  } catch {
    return null
  }
}

export function isDraftStorageAvailable(): boolean {
  if (availability !== null) return availability
  const probe = `${DRAFT_KEY_PREFIX}probe`
  try {
    localStorage.setItem(probe, '1')
    localStorage.getItem(probe)
    localStorage.removeItem(probe)
    availability = true
  } catch {
    availability = false
  }
  return availability
}

export function readDraft(playbookId: string, slot: DraftSlot): DraftEnvelope | null {
  const key = keyFor(playbookId, slot)
  let raw: string | null
  try {
    raw = localStorage.getItem(key)
  } catch {
    return null
  }
  if (raw === null) return null

  const envelope = parseEnvelope(raw)
  if (envelope === null) removeKey(key)
  return envelope
}

export function writeDraft(envelope: DraftEnvelope, slot: DraftSlot): WriteResult {
  try {
    localStorage.setItem(keyFor(envelope.playbookId, slot), JSON.stringify(envelope))
    return { stored: true }
  } catch {
    return { stored: false }
  }
}

export function cancelPendingDraftWrite(playbookId: string): void {
  const pending = pendingWrites.get(playbookId)
  if (pending === undefined) return
  clearTimeout(pending.timer)
  pendingWrites.delete(playbookId)
}

export function clearDraft(playbookId: string, slot: DraftSlot): void {
  if (slot === 'active') cancelPendingDraftWrite(playbookId)
  removeKey(keyFor(playbookId, slot))
}

function whenActiveSlotIsWritable(
  playbookId: string,
  setAsideSlot: DraftSlot | null,
  write: () => void,
): void {
  if (setAsideSlot === 'active') {
    cancelPendingDraftWrite(playbookId)
    return
  }
  write()
}

export function scheduleActiveWrite(
  envelope: DraftEnvelope,
  setAsideSlot: DraftSlot | null,
  onResult: (result: WriteResult) => void,
): void {
  whenActiveSlotIsWritable(envelope.playbookId, setAsideSlot, () => {
    cancelPendingDraftWrite(envelope.playbookId)
    const timer = setTimeout(() => {
      pendingWrites.delete(envelope.playbookId)
      onResult(writeDraft(envelope, 'active'))
    }, DRAFT_DEBOUNCE_MS)
    pendingWrites.set(envelope.playbookId, { envelope, onResult, timer })
  })
}

export function writeActiveSlotNow(
  envelope: DraftEnvelope,
  setAsideSlot: DraftSlot | null,
): WriteResult | null {
  let result: WriteResult | null = null
  whenActiveSlotIsWritable(envelope.playbookId, setAsideSlot, () => {
    cancelPendingDraftWrite(envelope.playbookId)
    result = writeDraft(envelope, 'active')
  })
  return result
}

export function flushActiveSlot(playbookId: string, setAsideSlot: DraftSlot | null): void {
  whenActiveSlotIsWritable(playbookId, setAsideSlot, () => {
    const pending = pendingWrites.get(playbookId)
    if (pending === undefined) return
    clearTimeout(pending.timer)
    pendingWrites.delete(playbookId)
    pending.onResult(writeDraft(pending.envelope, 'active'))
  })
}

export function moveActiveToDeferred(playbookId: string): {
  stored: boolean
  envelope: DraftEnvelope | null
} {
  cancelPendingDraftWrite(playbookId)
  const envelope = readDraft(playbookId, 'active')
  if (envelope === null) return { stored: true, envelope: null }

  const deferred: DraftEnvelope = { ...envelope, savedAt: Date.now() }
  if (!writeDraft(deferred, 'deferred').stored) return { stored: false, envelope }

  removeKey(keyFor(playbookId, 'active'))
  return { stored: true, envelope: deferred }
}

export function pruneExpiredDrafts(now: number = Date.now()): void {
  let keys: string[]
  try {
    keys = Object.keys(localStorage)
  } catch {
    return
  }

  for (const key of keys) {
    if (!key.startsWith(DRAFT_KEY_PREFIX)) continue
    let raw: string | null
    try {
      raw = localStorage.getItem(key)
    } catch {
      continue
    }
    const envelope = parseEnvelope(raw)
    if (envelope === null || now - envelope.savedAt > DRAFT_MAX_AGE_MS) removeKey(key)
  }
}

export function __resetDraftStorageForTests(): void {
  for (const playbookId of [...pendingWrites.keys()]) cancelPendingDraftWrite(playbookId)
  availability = null
}
