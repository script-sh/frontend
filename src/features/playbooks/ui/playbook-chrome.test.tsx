import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { type ReactNode, useEffect } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { routes } from '@/shared/config/routes'
import messages from '@/shared/i18n/messages/en.json'
import { queryKeys } from '@/shared/lib/query/query-keys'
import type { PlaybookResponse } from '../api/types'
import { playbookResponse } from '../model/draft-fixtures'
import { PlaybookChrome } from './playbook-chrome'

const { pathname, getPlaybook, role } = vi.hoisted(() => ({
  pathname: { value: '/playbooks/pb-1' },
  getPlaybook: vi.fn(),
  role: { value: 'owner' as string | null },
}))

vi.mock('@/features/workspaces', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useWorkspaceRole: () => role.value,
}))

vi.mock('@/shared/i18n/navigation', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  usePathname: () => pathname.value,
}))

vi.mock('../api/get-playbook', () => ({ getPlaybook }))

let client: QueryClient

function mount(children: ReactNode) {
  return render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <QueryClientProvider client={client}>
        <PlaybookChrome playbookId="pb-1">{children}</PlaybookChrome>
      </QueryClientProvider>
    </NextIntlClientProvider>,
  )
}

function Child(): ReactNode {
  useEffect(() => {
    document.body.dataset.mounts = String(Number(document.body.dataset.mounts ?? '0') + 1)
  }, [])
  return <p data-testid="child">page</p>
}

beforeEach(() => {
  pathname.value = routes.playbook('pb-1')
  role.value = 'owner'
  getPlaybook.mockReset()
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  delete document.body.dataset.mounts
})

afterEach(() => {
  client.clear()
})

describe('PlaybookChrome slots', () => {
  it('offers no breadcrumb link and no tab while the query has no data, and still renders the page inside the container', async () => {
    getPlaybook.mockReturnValue(new Promise(() => undefined))

    mount(<Child />)

    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.queryByRole('navigation')).toBeNull()
    const child = await screen.findByTestId('child')
    expect(child.parentElement?.tagName).toBe('DIV')
    expect(child.parentElement?.className).not.toBe('')
  })

  it('offers no breadcrumb link and no tab when the first fetch failed outright', async () => {
    getPlaybook.mockRejectedValue(new Error('offline'))

    mount(<Child />)
    await waitFor(() =>
      expect(client.getQueryState(queryKeys.playbook('pb-1'))?.status).toBe('error'),
    )

    const child = await screen.findByTestId('child')
    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.queryByRole('navigation')).toBeNull()
    expect(child.parentElement?.tagName).toBe('DIV')
    expect(child.parentElement?.className).not.toBe('')
  })

  it.each([
    [routes.playbook('pb-1'), 'Overview'],
    [routes.playbookSteps('pb-1'), 'Steps'],
    [routes.playbookRun('pb-1'), 'Run'],
    [routes.playbookSettings('pb-1'), 'Settings'],
    [routes.playbookScript('pb-1'), 'Script'],
    [routes.playbookCompare('pb-1'), 'Versions'],
    [routes.playbookActivity('pb-1'), 'Activity'],
    [routes.playbookMachines('pb-1'), 'Activity'],
  ])('marks exactly one of the seven tabs current for %s', async (path, expected) => {
    getPlaybook.mockResolvedValue(playbookResponse(2))
    pathname.value = path

    mount(<Child />)

    const strip = await screen.findByRole('navigation', { name: 'Playbook sections' })
    const tabs = within(strip).getAllByRole('listitem')
    expect(tabs).toHaveLength(7)
    const currentTabs = tabs.filter((tab) => tab.querySelector('[aria-current="page"]') !== null)
    expect(currentTabs).toHaveLength(1)
    expect(currentTabs[0]).toHaveTextContent(expected)
  })

  it.each([
    ['viewer', 6],
    [null, 6],
    ['editor', 7],
  ])('offers the settings tab only to a role that may edit (%s)', async (held, count) => {
    getPlaybook.mockResolvedValue(playbookResponse(2))
    role.value = held

    mount(<Child />)

    const strip = await screen.findByRole('navigation', { name: 'Playbook sections' })
    expect(within(strip).getAllByRole('listitem')).toHaveLength(count)
  })

  it('shows the breadcrumb but no tab strip on the editor route', async () => {
    getPlaybook.mockResolvedValue(playbookResponse(2))
    pathname.value = routes.playbookEdit('pb-1')

    mount(<Child />)

    expect(await screen.findByRole('link', { name: 'Nginx on a fresh box' })).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Playbook sections' })).toBeNull()
  })
})

describe('PlaybookChrome element tree', () => {
  it('does not remount the page when a refetch fails with the value still cached', async () => {
    pathname.value = routes.playbookEdit('pb-1')
    let release: (value: PlaybookResponse) => void = () => undefined
    getPlaybook.mockReturnValueOnce(
      new Promise<PlaybookResponse>((resolve) => {
        release = resolve
      }),
    )

    mount(<Child />)
    await screen.findByTestId('child')
    expect(screen.queryByRole('link')).toBeNull()

    release(playbookResponse(2))
    await screen.findByRole('link', { name: 'Nginx on a fresh box' })

    getPlaybook.mockRejectedValueOnce(new Error('offline'))
    await client.refetchQueries({ queryKey: queryKeys.playbook('pb-1') })
    await waitFor(() =>
      expect(client.getQueryState(queryKeys.playbook('pb-1'))?.status).toBe('error'),
    )

    expect(document.body.dataset.mounts).toBe('1')
    expect(screen.getByRole('link', { name: 'Nginx on a fresh box' })).toBeInTheDocument()
  })
})
