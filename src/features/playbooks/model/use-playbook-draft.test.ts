import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DRAFT_DEBOUNCE_MS } from '@/shared/config/constants'
import { envelopeJson, firstPackageName, playbookResponse } from './draft-fixtures'
import { __resetDraftStorageForTests } from './draft-storage'
import { usePlaybookDraft } from './use-playbook-draft'

const ACTIVE = 'sh:draft:pb-1'
const DEFERRED = 'sh:draft:pb-1:deferred'

function mountDraft(server = playbookResponse(1)) {
  return renderHook(() => usePlaybookDraft({ mode: 'edit', playbookId: 'pb-1', server }))
}

function typeAName(draft: ReturnType<typeof mountDraft>, name: string): void {
  const key = draft.result.current.state.steps[0]?.key ?? ''
  act(() => {
    draft.result.current.dispatch({ type: 'patchPayload', key, patch: { name } })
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
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('usePlaybookDraft writes', () => {
  it('T-13 clears the active slot on 201', () => {
    const draft = mountDraft()
    typeAName(draft, 'apache')
    act(() => {
      vi.advanceTimersByTime(DRAFT_DEBOUNCE_MS)
    })
    expect(storedName(ACTIVE)).toBe('apache')

    act(() => {
      draft.result.current.onPublishStarted()
    })
    act(() => {
      draft.result.current.onPublished({
        steps: playbookResponse(2).current_version.steps,
        targets: ['ubuntu'],
        versionNumber: 2,
      })
    })

    expect(localStorage.getItem(ACTIVE)).toBeNull()
  })

  it('T-14 leaves the active slot byte-exact on 409', () => {
    const draft = mountDraft()
    typeAName(draft, 'apache')
    act(() => {
      vi.advanceTimersByTime(DRAFT_DEBOUNCE_MS)
    })
    const before = localStorage.getItem(ACTIVE)

    act(() => {
      draft.result.current.onPublishStarted()
    })
    act(() => {
      draft.result.current.onPublishFailed()
    })

    expect(localStorage.getItem(ACTIVE)).toBe(before)
  })

  it('T-17 clears both slots on delete', () => {
    localStorage.setItem(DEFERRED, envelopeJson({ baseVersionNumber: 1, name: 'set-aside' }))
    const draft = mountDraft()
    typeAName(draft, 'apache')
    act(() => {
      vi.advanceTimersByTime(DRAFT_DEBOUNCE_MS)
    })

    act(() => {
      draft.result.current.onDeleted()
    })

    expect(localStorage.getItem(ACTIVE)).toBeNull()
    expect(localStorage.getItem(DEFERRED)).toBeNull()
  })

  it('T-12 flushes an edit made 100 ms before Publish', () => {
    const draft = mountDraft()
    typeAName(draft, 'apache')
    act(() => {
      vi.advanceTimersByTime(100)
    })
    expect(localStorage.getItem(ACTIVE)).toBeNull()

    act(() => {
      draft.result.current.onPublishStarted()
    })

    expect(storedName(ACTIVE)).toBe('apache')
  })

  it('flushes on unmount', () => {
    const draft = mountDraft()
    typeAName(draft, 'apache')
    act(() => {
      vi.advanceTimersByTime(100)
    })

    act(() => {
      draft.unmount()
    })

    expect(storedName(ACTIVE)).toBe('apache')
  })

  it('an edit while staleDeferred survives a remount through the debounce alone', () => {
    localStorage.setItem(DEFERRED, envelopeJson({ baseVersionNumber: 1, name: 'set-aside' }))
    const first = mountDraft()
    typeAName(first, 'apache')
    act(() => {
      vi.advanceTimersByTime(DRAFT_DEBOUNCE_MS)
    })
    act(() => {
      first.unmount()
    })

    const second = mountDraft()
    const payload = second.result.current.state.steps[0]?.payload

    expect(payload?.module === 'package' ? payload.name : null).toBe('apache')
    expect(storedName(DEFERRED)).toBe('set-aside')
  })

  it('T-16 rebases a dirty editor rather than replacing it when no draft can be read back', () => {
    const write = Storage.prototype.setItem
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('no room', 'QuotaExceededError')
    })

    const draft = mountDraft()
    typeAName(draft, 'apache')
    act(() => {
      draft.result.current.onPublishStarted()
    })
    act(() => {
      draft.result.current.onServerMoved(playbookResponse(2))
    })

    const payload = draft.result.current.state.steps[0]?.payload
    expect(payload?.module === 'package' ? payload.name : null).toBe('apache')
    expect(draft.result.current.phase).toBe('dirty')
    expect(draft.result.current.baseVersionNumber).toBe(2)
    vi.mocked(Storage.prototype.setItem).mockImplementation(write)
  })

  it('T-10 never writes the deferred slot', () => {
    localStorage.setItem(DEFERRED, envelopeJson({ baseVersionNumber: 1, name: 'set-aside' }))
    const draft = mountDraft()
    typeAName(draft, 'apache')
    act(() => {
      vi.advanceTimersByTime(DRAFT_DEBOUNCE_MS)
    })

    expect(storedName(ACTIVE)).toBe('apache')
    expect(storedName(DEFERRED)).toBe('set-aside')
  })
})
