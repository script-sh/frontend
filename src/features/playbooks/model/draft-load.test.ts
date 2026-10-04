import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { envelopeJson, playbookResponse } from './draft-fixtures'
import { __resetDraftStorageForTests } from './draft-storage'
import { usePlaybookDraft } from './use-playbook-draft'

const ACTIVE = 'sh:draft:pb-1'
const DEFERRED = 'sh:draft:pb-1:deferred'
const SERVER_VERSION = 2

function loadWith(keys: { active?: string; deferred?: string }) {
  if (keys.active !== undefined) localStorage.setItem(ACTIVE, keys.active)
  if (keys.deferred !== undefined) localStorage.setItem(DEFERRED, keys.deferred)
  const { result } = renderHook(() =>
    usePlaybookDraft({
      mode: 'edit',
      playbookId: 'pb-1',
      server: playbookResponse(SERVER_VERSION),
    }),
  )
  const payload = result.current.state.steps[0]?.payload
  return {
    cell: result.current.loadedAs,
    phase: result.current.phase,
    onScreen: payload !== undefined && payload.module === 'package' ? payload.name : null,
    setAsideSlot: result.current.setAsideSlot,
    serverMoved: result.current.serverMovedWhileDeferred,
  }
}

const working = envelopeJson({ baseVersionNumber: SERVER_VERSION, name: 'working' })
const stale = envelopeJson({ baseVersionNumber: SERVER_VERSION - 1, name: 'working' })
const setAside = envelopeJson({ baseVersionNumber: SERVER_VERSION - 1, name: 'set-aside' })

beforeEach(() => {
  localStorage.clear()
  __resetDraftStorageForTests()
})

describe('usePlaybookDraft load', () => {
  it('L1 shows the server snapshot when nothing is stored', () => {
    expect(loadWith({})).toEqual({
      cell: 'L1',
      phase: 'clean',
      onScreen: 'nginx',
      setAsideSlot: null,
      serverMoved: false,
    })
  })

  it('L2 shows the snapshot and offers the deferred slot in the banner', () => {
    expect(loadWith({ deferred: setAside })).toEqual({
      cell: 'L2',
      phase: 'staleDeferred',
      onScreen: 'nginx',
      setAsideSlot: 'deferred',
      serverMoved: false,
    })
  })

  it('L3 puts a current active slot on screen', () => {
    expect(loadWith({ active: working })).toEqual({
      cell: 'L3',
      phase: 'dirty',
      onScreen: 'working',
      setAsideSlot: null,
      serverMoved: false,
    })
  })

  it('L4 puts a current active slot on screen beside the banner', () => {
    expect(loadWith({ active: working, deferred: setAside })).toEqual({
      cell: 'L4',
      phase: 'staleDeferred',
      onScreen: 'working',
      setAsideSlot: 'deferred',
      serverMoved: false,
    })
  })

  it('L5 shows the snapshot and opens the dialog over a stale active slot', () => {
    expect(loadWith({ active: stale })).toEqual({
      cell: 'L5',
      phase: 'stalePrompt',
      onScreen: 'nginx',
      setAsideSlot: null,
      serverMoved: false,
    })
  })

  it('L6 loads the stale active slot rather than stranding it, and reports the move', () => {
    expect(loadWith({ active: stale, deferred: setAside })).toEqual({
      cell: 'L6',
      phase: 'staleDeferred',
      onScreen: 'working',
      setAsideSlot: 'deferred',
      serverMoved: true,
    })
  })

  it('L8 deletes an unparseable slot and recomputes over what remains', () => {
    const loaded = loadWith({ active: '{"schema":2,"nope":true}' })

    expect(localStorage.getItem(ACTIVE)).toBeNull()
    expect(loaded).toEqual({
      cell: 'L1',
      phase: 'clean',
      onScreen: 'nginx',
      setAsideSlot: null,
      serverMoved: false,
    })
  })
})
