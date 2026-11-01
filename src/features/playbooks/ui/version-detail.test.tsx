import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { Component, type ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '@/shared/i18n/messages/en.json'
import type { VersionResponse } from '../api/types'
import { playbookResponse, stepResponse } from '../model/draft-fixtures'
import { VersionDetail } from './version-detail'

const { getPlaybook, getVersion, notFound } = vi.hoisted(() => ({
  getPlaybook: vi.fn(),
  getVersion: vi.fn(),
  notFound: vi.fn(),
}))

vi.mock('../api/get-playbook', () => ({ getPlaybook }))
vi.mock('../api/get-version', () => ({ getVersion }))
vi.mock('@/shared/i18n/navigation', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  notFound,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}))

const PLAYBOOK_ID = 'A1B2C3D4-0000-0000-0000-000000000000'

function versionResponse(playbookId: string): VersionResponse {
  return {
    id: 'v-2',
    playbook_id: playbookId,
    version_number: 2,
    targets: ['ubuntu'],
    context: {},
    revoked_at: null,
    restored_from_version_id: null,
    pullable: true,
    pulls: { count: 0, last_pulled_at: null },
    required_variables: [],
    created_at: '2026-01-01T00:00:00Z',
    steps: [stepResponse(0, { module: 'package', name: 'nginx', state: 'present' })],
  }
}

function playbookWithId(id: string) {
  return { ...playbookResponse(2), id }
}

class Boundary extends Component<{ children: ReactNode }, { crashed: boolean }> {
  override state = { crashed: false }
  static getDerivedStateFromError() {
    return { crashed: true }
  }
  override render() {
    return this.state.crashed ? null : this.props.children
  }
}

function mount(routeParam: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <QueryClientProvider client={client}>
        <Boundary>
          <VersionDetail playbookId={routeParam} versionId="v-2" />
        </Boundary>
      </QueryClientProvider>
    </NextIntlClientProvider>,
  )
}

beforeEach(() => {
  getPlaybook.mockReset()
  getVersion.mockReset()
  notFound.mockReset()
  notFound.mockImplementation(() => {
    throw new Error('NEXT_NOT_FOUND')
  })
})

describe('VersionDetail nested-route mismatch', () => {
  it('refuses a version that belongs to another playbook', async () => {
    getPlaybook.mockResolvedValue(playbookWithId(PLAYBOOK_ID))
    getVersion.mockResolvedValue(versionResponse('other-playbook'))

    mount(PLAYBOOK_ID)

    await waitFor(() => expect(notFound).toHaveBeenCalled())
    expect(screen.queryByRole('listitem')).toBeNull()
  })

  it('renders the steps when both responses name the same playbook', async () => {
    getPlaybook.mockResolvedValue(playbookWithId(PLAYBOOK_ID))
    getVersion.mockResolvedValue(versionResponse(PLAYBOOK_ID))

    mount(PLAYBOOK_ID)

    expect(await screen.findByRole('listitem')).toBeInTheDocument()
    expect(notFound).not.toHaveBeenCalled()
  })

  it('renders the steps when the route param differs from the response only in case', async () => {
    getPlaybook.mockResolvedValue(playbookWithId(PLAYBOOK_ID))
    getVersion.mockResolvedValue(versionResponse(PLAYBOOK_ID))

    mount(PLAYBOOK_ID.toLowerCase())

    expect(await screen.findByRole('listitem')).toBeInTheDocument()
    expect(notFound).not.toHaveBeenCalled()
  })
})
