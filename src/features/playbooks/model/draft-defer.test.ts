import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DRAFT_MAX_AGE_MS } from '@/shared/config/constants'
import { envelopeJson, firstPackageName, playbookResponse } from './draft-fixtures'
import { __resetDraftStorageForTests, pruneExpiredDrafts } from './draft-storage'
import { usePlaybookDraft } from './use-playbook-draft'

const ACTIVE = 'sh:draft:pb-1'
const DEFERRED = 'sh:draft:pb-1:deferred'
const DAY_MS = 24 * 60 * 60 * 1_000

function mountOverStaleSlot(savedAt: number) {
  localStorage.setItem(ACTIVE, envelopeJson({ baseVersionNumber: 1, savedAt, name: 'working' }))
  return renderHook(() =>
    usePlaybookDraft({ mode: 'edit', playbookId: 'pb-1', server: playbookResponse(2) }),
  )
}

function refuseDeferredWrites(): void {
  const write = Storage.prototype.setItem
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
    this: Storage,
    key: string,
    value: string,
  ) {
    if (key.endsWith(':deferred')) throw new DOMException('no room', 'QuotaExceededError')
    write.call(this, key, value)
  })
}

function refuseAllWrites(): void {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('no room', 'QuotaExceededError')
  })
}

function storedName(key: string): string | null {
  const raw = localStorage.getItem(key)
  if (raw === null) return null
  return firstPackageName((JSON.parse(raw) as { steps: { payload: unknown }[] }).steps)
}

beforeEach(() => {
  localStorage.clear()
  __resetDraftStorageForTests()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('T-7 deferral', () => {
  it('moves the document rather than copying it', () => {
    const draft = mountOverStaleSlot(Date.now())

    act(() => {
      draft.result.current.deferStaleDraft()
    })

    expect(localStorage.getItem(ACTIVE)).toBeNull()
    expect(storedName(DEFERRED)).toBe('working')
    expect(draft.result.current.setAsideSlot).toBe('deferred')
    expect(draft.result.current.phase).toBe('staleDeferred')
  })

  it('refreshes savedAt so a long-abandoned document survives the prune while its banner is up', () => {
    const now = Date.now()
    const draft = mountOverStaleSlot(now - 25 * DAY_MS)

    act(() => {
      draft.result.current.deferStaleDraft()
    })
    pruneExpiredDrafts(now - 25 * DAY_MS + DRAFT_MAX_AGE_MS + DAY_MS)

    expect(storedName(DEFERRED)).toBe('working')
  })
})

describe('T-8 restore', () => {
  it('keeps offering the set-aside document when the restoring write is refused', () => {
    localStorage.setItem(DEFERRED, envelopeJson({ baseVersionNumber: 1, name: 'set-aside' }))
    const draft = renderHook(() =>
      usePlaybookDraft({ mode: 'edit', playbookId: 'pb-1', server: playbookResponse(2) }),
    )
    refuseAllWrites()

    act(() => {
      draft.result.current.restoreSetAside()
    })

    const payload = draft.result.current.state.steps[0]?.payload
    expect(payload?.module === 'package' ? payload.name : null).toBe('set-aside')
    expect(storedName(DEFERRED)).toBe('set-aside')
    expect(draft.result.current.setAside).not.toBeNull()
    expect(draft.result.current.storageRefusedWrite).toBe(true)
  })
})

describe('T-7q the quota fallback', () => {
  it('completes the transition, leaving the active slot untouched', () => {
    const draft = mountOverStaleSlot(Date.now())
    const before = localStorage.getItem(ACTIVE)
    refuseDeferredWrites()

    act(() => {
      draft.result.current.deferStaleDraft()
    })

    expect(localStorage.getItem(ACTIVE)).toBe(before)
    expect(localStorage.getItem(DEFERRED)).toBeNull()
    expect(draft.result.current.setAsideSlot).toBe('active')
    expect(draft.result.current.phase).toBe('staleDeferred')
  })

  it('holds later edits in memory, so unmounting cannot overwrite the set-aside document', () => {
    const draft = mountOverStaleSlot(Date.now())
    const before = localStorage.getItem(ACTIVE)
    refuseDeferredWrites()

    act(() => {
      draft.result.current.deferStaleDraft()
    })
    const key = draft.result.current.state.steps[0]?.key ?? ''
    act(() => {
      draft.result.current.dispatch({ type: 'patchPayload', key, patch: { name: 'typed' } })
    })
    act(() => {
      draft.unmount()
    })

    expect(localStorage.getItem(ACTIVE)).toBe(before)
  })
})
