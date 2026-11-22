import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '@/shared/lib/test/render-with-providers'
import type { ChecklistFacts } from '../model/checklist'
import { GettingStarted } from './getting-started'

const FACTS: ChecklistFacts = {
  machines: false,
  playbooks: false,
  chats: false,
  invite: null,
}

function sidebar(userId: number) {
  return (
    <>
      <a href="/" data-tour="assistant">
        Assistant
      </a>
      <a href="/fleet" data-tour="fleet">
        Fleet
      </a>
      <GettingStarted userId={userId} facts={FACTS} ready />
    </>
  )
}

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(): void {}
      disconnect(): void {}
    },
  )
  vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([
    new DOMRect(0, 0, 10, 10),
  ] as unknown as DOMRectList)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  localStorage.clear()
})

describe('GettingStarted tour', () => {
  it.each([
    ['Skip', 21],
    ['Escape', 22],
  ])('never comes back after %s', async (how, userId) => {
    const user = userEvent.setup()
    const first = renderWithProviders(sidebar(userId))
    await screen.findByRole('dialog', { name: 'Assistant' })

    if (how === 'Skip') await user.click(screen.getByRole('button', { name: 'Skip tour' }))
    else await user.keyboard('{Escape}')

    expect(screen.queryByRole('dialog')).toBeNull()
    first.unmount()
    renderWithProviders(sidebar(userId))
    await screen.findByRole('button', { name: /Getting started/ })
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
