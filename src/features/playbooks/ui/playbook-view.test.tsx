import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '@/shared/i18n/messages/en.json'
import { envelopeJson, playbookResponse } from '../model/draft-fixtures'
import { __resetDraftStorageForTests, flushActiveSlot } from '../model/draft-storage'
import { PlaybookView } from './playbook-view'

const { getPlaybook } = vi.hoisted(() => ({ getPlaybook: vi.fn() }))
vi.mock('../api/get-playbook', () => ({ getPlaybook }))

const ACTIVE = 'sh:draft:pb-1'
const DEFERRED = 'sh:draft:pb-1:deferred'
const UNRELATED = 'sh:draft:pb-9'
const SERVER_VERSION = 2

const current = envelopeJson({ baseVersionNumber: SERVER_VERSION, name: 'working' })
const stale = envelopeJson({ baseVersionNumber: SERVER_VERSION - 1, name: 'working' })
const setAside = envelopeJson({ baseVersionNumber: SERVER_VERSION - 1, name: 'set-aside' })

async function view() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const rendered = render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <QueryClientProvider client={client}>
        <PlaybookView playbookId="pb-1" />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  )
  await screen.findByRole('list')
  return rendered
}

function continueLink(): HTMLElement | null {
  return screen.queryByRole('link', { name: 'Continue editing' })
}

function bannerLines(): string[] {
  const banner = continueLink()?.parentElement
  if (banner === null || banner === undefined) return []
  return within(banner)
    .queryAllByRole('paragraph')
    .map((line) => line.textContent ?? '')
}

function draftKeys(): Array<[string, string]> {
  return Object.keys(localStorage)
    .filter((key) => key.startsWith('sh:draft:'))
    .sort()
    .map((key) => [key, localStorage.getItem(key) ?? ''])
}

beforeEach(() => {
  localStorage.clear()
  __resetDraftStorageForTests()
  getPlaybook.mockReset()
  getPlaybook.mockResolvedValue(playbookResponse(SERVER_VERSION))
})

describe('the banner says what the next editor mount will find', () => {
  it('L1 renders no banner at all', async () => {
    await view()

    expect(continueLink()).toBeNull()
    expect(bannerLines()).toEqual([])
  })

  it('L2 names the set-aside changes and nothing else', async () => {
    localStorage.setItem(DEFERRED, setAside)

    await view()

    expect(bannerLines()).toEqual([
      'You have changes set aside on this device, made against version 1.',
    ])
  })

  it('L3 names the unsaved changes and nothing else', async () => {
    localStorage.setItem(ACTIVE, current)

    await view()

    expect(bannerLines()).toHaveLength(1)
    expect(bannerLines()[0]).toContain('unsaved changes on this device')
  })

  it('L4 names both documents', async () => {
    localStorage.setItem(ACTIVE, current)
    localStorage.setItem(DEFERRED, setAside)

    await view()
    const lines = bannerLines()
    expect(lines).toHaveLength(2)
    expect(lines[0]).toContain('unsaved changes on this device')
    expect(lines[1]).toBe('There are also changes set aside, made against version 1.')
  })

  it('L5 names both version numbers', async () => {
    localStorage.setItem(ACTIVE, stale)

    await view()

    expect(bannerLines()).toEqual([
      'You have unsaved changes made against version 1. This playbook is now on version 2.',
    ])
  })

  it('L6 names the stale base and the set-aside changes, both facts', async () => {
    localStorage.setItem(ACTIVE, stale)
    localStorage.setItem(DEFERRED, setAside)

    await view()
    const lines = bannerLines()
    expect(lines).toEqual([
      'You have unsaved changes made against version 1. This playbook is now on version 2.',
      'There are also changes set aside, made against version 1.',
    ])
  })
})

describe('the read page writes nothing', () => {
  it('leaves every draft key byte-identical and schedules no write', async () => {
    localStorage.setItem(ACTIVE, current)
    localStorage.setItem(DEFERRED, setAside)
    localStorage.setItem(UNRELATED, current)
    const before = draftKeys()

    const { unmount } = await view()
    await userEvent.click(screen.getAllByRole('button', { expanded: false })[0] as HTMLElement)
    unmount()

    expect(draftKeys()).toEqual(before)

    flushActiveSlot('pb-1', null)

    expect(draftKeys()).toEqual(before)
  })
})
