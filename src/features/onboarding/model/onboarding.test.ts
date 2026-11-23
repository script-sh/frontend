import { afterEach, describe, expect, it, vi } from 'vitest'
import { type ChecklistFacts, checklistItems } from './checklist'
import { finishTour, parseOnboarding, readOnboarding, toggleTick } from './onboarding-store'

const NOTHING_KNOWN: ChecklistFacts = {
  machines: undefined,
  playbooks: undefined,
  chats: undefined,
  invite: null,
}

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
})

describe('onboarding store', () => {
  it('keeps the tour finished after Skip, under the user key, without losing ticks', () => {
    toggleTick(7, 'drift')
    finishTour(7)

    const stored = parseOnboarding(localStorage.getItem('sh:onboarding:7'))
    expect(stored).toEqual({ tourDone: true, dismissed: false, ticks: ['drift'], connect: null })
    expect(readOnboarding(8).tourDone).toBe(false)
  })

  it('renders defaults when storage throws and still remembers Skip for the session', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied')
    })

    expect(readOnboarding(9).tourDone).toBe(false)
    expect(() => finishTour(9)).not.toThrow()
    expect(readOnboarding(9).tourDone).toBe(true)
  })

  it('reads a corrupt or foreign value as a fresh start', () => {
    expect(parseOnboarding('{').tourDone).toBe(false)
    expect(parseOnboarding('{"tour":"done","ticks":["drift","bogus",3]}').ticks).toEqual(['drift'])
  })
})

describe('checklist', () => {
  it('counts nothing done while the facts are still loading', () => {
    expect(checklistItems(NOTHING_KNOWN, []).filter((item) => item.done)).toEqual([])
  })

  it('derives done from data, and a stray tick never marks a derived item', () => {
    const items = checklistItems({ ...NOTHING_KNOWN, machines: true, playbooks: false }, [
      'playbook',
      'drift',
    ])
    const done = Object.fromEntries(items.map((item) => [item.id, item.done]))

    expect(done).toEqual({ server: true, playbook: false, drift: true, assistant: false })
  })

  it('offers the invitation only where the person may invite', () => {
    const withInvite = checklistItems(
      { ...NOTHING_KNOWN, invite: { workspaceId: 'org-1', teammates: true } },
      [],
    )

    expect(withInvite.find((item) => item.id === 'invite')?.done).toBe(true)
    expect(checklistItems(NOTHING_KNOWN, []).some((item) => item.id === 'invite')).toBe(false)
  })
})
