import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '@/shared/i18n/messages/en.json'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { getListing, putListing } from '../api/catalog'
import { postPlaybookDelete } from '../api/delete-playbook'
import { getPlaybook } from '../api/get-playbook'
import { patchPlaybook } from '../api/rename-playbook'
import { patchPlaybookAccess } from '../api/set-access'
import type { PlaybookResponse, PlaybookSummaryResponse } from '../api/types'
import { playbookResponse } from '../model/draft-fixtures'
import { PlaybookSettings } from './playbook-settings'
import { renderWithProviders } from './test-harness'

vi.mock('../api/get-playbook', () => ({ getPlaybook: vi.fn() }))
vi.mock('../api/rename-playbook', () => ({ patchPlaybook: vi.fn() }))
vi.mock('../api/delete-playbook', () => ({ postPlaybookDelete: vi.fn() }))
vi.mock('../api/set-access', () => ({ patchPlaybookAccess: vi.fn() }))
vi.mock('../api/catalog', () => ({
  getListing: vi.fn(),
  putListing: vi.fn(),
  deleteListing: vi.fn(),
}))
vi.mock('../api/ip-rules', () => ({
  getIpRules: () => Promise.resolve({ items: [] }),
  postIpRule: vi.fn(),
  deleteIpRule: vi.fn(),
}))
const { role } = vi.hoisted(() => ({ role: { value: 'owner' as string | null } }))

vi.mock('@/features/workspaces', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useWorkspaceRole: () => role.value,
  useCurrentWorkspace: () => ({
    workspaces: [],
    current: undefined,
    scope: null,
    select: () => undefined,
  }),
}))
vi.mock('@/shared/i18n/navigation', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  useRouter: () => ({ replace: () => undefined, push: () => undefined, refresh: () => undefined }),
}))

async function openSettings() {
  renderWithProviders(<PlaybookSettings playbookId="pb-1" />)
  await screen.findByLabelText('Title')
}

function renameAnswers(title: string): Promise<PlaybookSummaryResponse> {
  const { current_version, ...summary } = playbookResponse(1)
  const { steps, playbook_id, context, ...version } = current_version
  return Promise.resolve({
    id: summary.id,
    workspace_id: summary.workspace_id,
    title,
    default_os_target: summary.default_os_target,
    visibility: summary.visibility,
    latest_link_enabled: summary.latest_link_enabled,
    tags: summary.tags,
    pulls: summary.pulls,
    created_at: summary.created_at,
    updated_at: '2026-02-02T00:00:00Z',
    current_version: { ...version, step_count: steps.length },
  })
}

beforeEach(() => {
  role.value = 'owner'
  vi.mocked(getPlaybook).mockResolvedValue(playbookResponse(1))
  vi.mocked(postPlaybookDelete).mockResolvedValue(undefined)
  vi.mocked(getListing).mockResolvedValue({ listed: false, listed_at: null })
  vi.mocked(putListing).mockResolvedValue({ listed: true, listed_at: '2026-10-31T00:00:00Z' })
  vi.mocked(patchPlaybook).mockImplementation((_id, body) => renameAnswers(body.title))
  vi.mocked(patchPlaybookAccess).mockImplementation(() => renameAnswers('Nginx on a fresh box'))
})

afterEach(() => {
  vi.resetAllMocks()
})

describe('the rename field', () => {
  it('survives a refetch that fails with the playbook still cached, keeping what was typed', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <QueryClientProvider client={client}>
          <PlaybookSettings playbookId="pb-1" />
        </QueryClientProvider>
      </NextIntlClientProvider>,
    )
    await screen.findByLabelText('Title')

    await userEvent.clear(screen.getByLabelText('Title'))
    await userEvent.type(screen.getByLabelText('Title'), 'Half-typed name')

    vi.mocked(getPlaybook).mockRejectedValue(new Error('offline'))
    await client.refetchQueries({ queryKey: queryKeys.playbook('pb-1') })
    await waitFor(() =>
      expect(client.getQueryState(queryKeys.playbook('pb-1'))?.status).toBe('error'),
    )

    expect(screen.getByLabelText('Title')).toHaveValue('Half-typed name')
    expect(screen.getByRole('button', { name: 'Delete this playbook' })).toBeInTheDocument()
  })

  it('merges the two fields PATCH is authoritative for, leaving the rest of the cached playbook intact', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <QueryClientProvider client={client}>
          <PlaybookSettings playbookId="pb-1" />
        </QueryClientProvider>
      </NextIntlClientProvider>,
    )
    await screen.findByLabelText('Title')

    await userEvent.clear(screen.getByLabelText('Title'))
    await userEvent.type(screen.getByLabelText('Title'), 'Renamed box')
    vi.mocked(getPlaybook).mockImplementation(() => new Promise(() => undefined))
    await userEvent.click(screen.getByRole('button', { name: 'Rename' }))
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Rename' })).toBeNull())

    const cached = client.getQueryData<PlaybookResponse>(queryKeys.playbook('pb-1'))
    expect(cached?.title).toBe('Renamed box')
    expect(cached?.updated_at).toBe('2026-02-02T00:00:00Z')
    expect(cached?.current_version.steps).toHaveLength(1)
    expect(cached?.default_context).toEqual({})
  })

  it('opens with the server title and offers no rename until it is edited', async () => {
    await openSettings()

    expect(screen.getByLabelText('Title')).toHaveValue('Nginx on a fresh box')
    expect(screen.queryByRole('button', { name: 'Rename' })).toBeNull()
  })

  it('offers no rename for an edit PATCH would strip back to the server title', async () => {
    await openSettings()

    await userEvent.type(screen.getByLabelText('Title'), '   ')

    expect(screen.getByLabelText('Title')).toHaveValue('Nginx on a fresh box   ')
    expect(screen.queryByRole('button', { name: 'Rename' })).toBeNull()
  })

  it('gates delete on the new title on the render after the 200, with no refetch resolved', async () => {
    await openSettings()

    await userEvent.clear(screen.getByLabelText('Title'))
    await userEvent.type(screen.getByLabelText('Title'), 'Renamed box')
    vi.mocked(getPlaybook).mockImplementation(() => new Promise(() => undefined))
    await userEvent.click(screen.getByRole('button', { name: 'Rename' }))
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Rename' })).toBeNull())

    await userEvent.click(screen.getByRole('button', { name: 'Delete this playbook' }))
    await userEvent.type(screen.getByLabelText('Type the title exactly to confirm'), 'Renamed box')

    const confirm = screen.getByRole('button', { name: 'Delete' })
    expect(confirm).not.toHaveAttribute('aria-disabled')
    await userEvent.click(confirm)
    expect(postPlaybookDelete).toHaveBeenCalledWith('pb-1', { confirm_title: 'Renamed box' })
  })

  it('does not fetch the playbook again once it has been deleted', async () => {
    await openSettings()
    expect(getPlaybook).toHaveBeenCalledTimes(1)

    await userEvent.click(screen.getByRole('button', { name: 'Delete this playbook' }))
    await userEvent.type(
      screen.getByLabelText('Type the title exactly to confirm'),
      'Nginx on a fresh box',
    )
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))

    await waitFor(() => expect(screen.queryByLabelText('Title')).toBeNull())
    expect(getPlaybook).toHaveBeenCalledTimes(1)
  })
})

describe('the access section', () => {
  it('sends only the field that changed, so two independent switches cannot overwrite each other', async () => {
    await openSettings()

    await userEvent.click(screen.getByRole('checkbox', { name: /always-latest/ }))

    await waitFor(() => expect(patchPlaybookAccess).toHaveBeenCalledTimes(1))
    expect(patchPlaybookAccess).toHaveBeenCalledWith('pb-1', { latest_link_enabled: true })
  })

  it('hides the moving-link control for a private playbook, which cannot serve one', async () => {
    vi.mocked(getPlaybook).mockResolvedValue({
      ...playbookResponse(1),
      visibility: 'private',
      latest_link_enabled: true,
    })
    await openSettings()

    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
    expect(screen.getByText(messages.playbooks.settings.listing.needsPublic)).toBeInTheDocument()
  })

  it('lists in the catalog through its own call, never through the access change', async () => {
    await openSettings()

    await userEvent.click(await screen.findByRole('checkbox', { name: /public catalog/ }))

    await waitFor(() => expect(putListing).toHaveBeenCalledWith('pb-1'))
    expect(patchPlaybookAccess).not.toHaveBeenCalled()
  })
})

describe('what a role is offered', () => {
  it('gives an editor the name and the tags but not access, deletion or moving', async () => {
    role.value = 'editor'
    await openSettings()

    expect(screen.getByLabelText('Title')).toBeInTheDocument()
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /delete/i })).not.toBeInTheDocument()
    expect(screen.queryByText(messages.workspaces.move.section)).not.toBeInTheDocument()
  })

  it('gives an admin access, deletion and moving', async () => {
    role.value = 'admin'
    await openSettings()

    expect(screen.getByRole('checkbox', { name: /always-latest/ })).toBeInTheDocument()
    expect(screen.getByText(messages.workspaces.move.section)).toBeInTheDocument()
  })
})
