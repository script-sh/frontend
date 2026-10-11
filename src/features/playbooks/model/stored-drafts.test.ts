import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { envelopeJson, playbookResponse } from './draft-fixtures'
import { __resetDraftStorageForTests } from './draft-storage'
import { readStoredDrafts } from './stored-drafts'
import { usePlaybookDraft } from './use-playbook-draft'

const ACTIVE = 'sh:draft:pb-1'
const DEFERRED = 'sh:draft:pb-1:deferred'
const SERVER_VERSION = 2

const current = envelopeJson({ baseVersionNumber: SERVER_VERSION, name: 'working' })
const stale = envelopeJson({ baseVersionNumber: SERVER_VERSION - 1, name: 'working' })
const setAside = envelopeJson({ baseVersionNumber: SERVER_VERSION - 1, name: 'set-aside' })

const CELLS: Array<[string, { active?: string; deferred?: string }]> = [
  ['L1', {}],
  ['L2', { deferred: setAside }],
  ['L3', { active: current }],
  ['L4', { active: current, deferred: setAside }],
  ['L5', { active: stale }],
  ['L6', { active: stale, deferred: setAside }],
]

beforeEach(() => {
  localStorage.clear()
  __resetDraftStorageForTests()
})

describe('the banner and the editor read one storage state the same way', () => {
  it.each(CELLS)('%s', (_name, keys) => {
    if (keys.active !== undefined) localStorage.setItem(ACTIVE, keys.active)
    if (keys.deferred !== undefined) localStorage.setItem(DEFERRED, keys.deferred)
    const server = playbookResponse(SERVER_VERSION)

    const banner = readStoredDrafts('pb-1', server.current_version.version_number)
    const { result } = renderHook(() =>
      usePlaybookDraft({ mode: 'edit', playbookId: 'pb-1', server }),
    )

    expect(banner.cell).toBe(result.current.loadedAs)
  })
})
