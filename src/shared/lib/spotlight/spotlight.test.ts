import { afterEach, describe, expect, it, vi } from 'vitest'
import { awaitSpotlight, SPOTLIGHT_WAIT_MS } from './spotlight'

function env(pathname: string) {
  const root = document.createElement('div')
  document.body.append(root)
  const state = { pathname }
  const reveal = vi.fn()
  return { root, state, reveal, value: { root, pathname: () => state.pathname, reveal } }
}

function section(root: HTMLElement, key: string) {
  const element = document.createElement('section')
  element.setAttribute('data-spotlight', key)
  root.append(element)
  return element
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

afterEach(() => {
  vi.useRealTimers()
  document.body.innerHTML = ''
})

describe('spotlight', () => {
  it('waits for the new page instead of lighting the same section on the page being left', async () => {
    const page = env('/playbooks/a/settings')
    section(page.root, 'danger_zone')
    awaitSpotlight(page.value, { key: 'danger_zone', pathname: '/workspaces/w' })
    expect(page.reveal).not.toHaveBeenCalled()

    page.state.pathname = '/workspaces/w'
    page.root.innerHTML = ''
    const target = section(page.root, 'danger_zone')
    await flush()
    expect(page.reveal).toHaveBeenCalledExactlyOnceWith(target)
  })

  it('stops waiting once cancelled or past the deadline', async () => {
    vi.useFakeTimers()
    const page = env('/settings')
    awaitSpotlight(page.value, { key: 'two_factor', pathname: '/settings' })
    vi.advanceTimersByTime(SPOTLIGHT_WAIT_MS)
    section(page.root, 'two_factor')
    await vi.runAllTimersAsync()
    expect(page.reveal).not.toHaveBeenCalled()
  })
})
