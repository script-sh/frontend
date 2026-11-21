import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useWorkspaceRole } from '@/features/workspaces'
import { ApiError } from '@/shared/lib/http/api-error'
import { renderWithProviders } from '@/shared/lib/test/render-with-providers'
import {
  type ChangeRequestDetail,
  decideChangeRequest,
  getChangeRequest,
  getVersionWait,
} from '../api/change-requests'
import { RequestDetail } from './request-detail'

vi.mock('@/features/workspaces', async (original) => ({
  ...(await original<typeof import('@/features/workspaces')>()),
  useWorkspaceRole: vi.fn(),
}))

vi.mock('@/features/fleet', async (original) => ({
  ...(await original<typeof import('@/features/fleet')>()),
  useMachinesByIds: () => ({ data: { found: new Map(), missing: [] } }),
}))

vi.mock('../api/change-requests', async (original) => ({
  ...(await original<typeof import('../api/change-requests')>()),
  getChangeRequest: vi.fn(),
  getVersionWait: vi.fn(),
  decideChangeRequest: vi.fn(),
}))

const step = { index: 0, hash_id: 'h1', payload: { module: 'package', name: 'nginx' }, context: {} }

function detail(overrides: Partial<ChangeRequestDetail> = {}): ChangeRequestDetail {
  return {
    id: 'cr-1',
    workspace_id: 'ws-1',
    operator: { id: 'op-1', name: 'claude' },
    kind: 'change',
    title: null,
    playbook_id: 'pb-1',
    playbook_title: 'Nginx',
    base_version_id: 'v-1',
    restored_from_version_id: null,
    rationale: 'Add jq.',
    state: 'pending',
    superseded_by: null,
    decided_by: null,
    decided_at: null,
    reason: null,
    version_id: null,
    targets: ['ubuntu'],
    rollout: null,
    rollout_state: 'none',
    rollout_reason: null,
    dispatch_id: null,
    created_at: '2026-11-07T00:00:00Z',
    context: null,
    baseTargets: ['ubuntu'],
    baseContext: {},
    baseSteps: [step],
    proposedSteps: [
      step,
      { ...step, index: 1, hash_id: 'h2', payload: { module: 'package', name: 'jq' } },
    ],
    jobs: [],
    ...overrides,
  } as ChangeRequestDetail
}

async function shown(role: 'admin' | 'editor', value: ChangeRequestDetail) {
  vi.mocked(useWorkspaceRole).mockReturnValue(role)
  vi.mocked(getChangeRequest).mockResolvedValue(value)
  vi.mocked(getVersionWait).mockResolvedValue({ awaitingApproval: false, versionNumber: 2 })
  renderWithProviders(<RequestDetail id="cr-1" />)
  await screen.findByRole('heading', { name: 'Nginx' })
}

afterEach(() => {
  vi.resetAllMocks()
})

describe('a change request', () => {
  it('offers Approve and Reject only to an admin, and only while it is pending', async () => {
    await shown('editor', detail())
    expect(screen.queryByRole('button', { name: 'Approve and publish' })).toBeNull()
    expect(screen.getByText('Waiting for an admin to decide.')).toBeTruthy()
  })

  it('offers no decision on a request that was already decided', async () => {
    await shown(
      'admin',
      detail({ state: 'approved', version_id: 'v-2', decided_at: '2026-11-07T01:00:00Z' }),
    )
    expect(screen.queryByRole('button', { name: 'Approve and publish' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Reject' })).toBeNull()
  })

  it('answers a stale approval by explaining it and leaving only Reject', async () => {
    await shown('admin', detail())
    vi.mocked(decideChangeRequest).mockRejectedValue(
      new ApiError({ status: 409, code: 'change_request_stale', message: 'stale' }),
    )
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: 'Approve and publish' }))
    await user.click(
      await screen.findByRole('button', { name: 'Approve and publish', hidden: false }),
    )
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })

    expect(await screen.findByText(/got a newer version since this was proposed/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Approve and publish' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Reject' })).toBeTruthy()
  })

  it('shows a pending create as a new playbook: no link, no missing-base warning, a create to confirm', async () => {
    await shown(
      'admin',
      detail({
        kind: 'create',
        title: 'Nginx',
        playbook_id: null,
        base_version_id: null,
        baseTargets: null,
        baseSteps: null,
      }),
    )
    const user = userEvent.setup()

    expect(screen.queryByRole('link', { name: 'Nginx' })).toBeNull()
    expect(screen.getByText('New playbook')).toBeTruthy()
    expect(screen.queryByText(/version it was proposed against is gone/)).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Approve and create' }))
    expect(await screen.findByText('Create the playbook Nginx?')).toBeTruthy()
    expect(
      screen.getByText(/new private playbook in this workspace with you as its author/),
    ).toBeTruthy()
  })

  it('still warns when a change lost its base version', async () => {
    await shown('admin', detail({ baseSteps: null }))
    expect(screen.getByText(/version it was proposed against is gone/)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Nginx' })).toBeTruthy()
  })

  it('renders what the agent wrote as text: no markup, no links', async () => {
    const { container } = { container: document.body }
    await shown('admin', detail({ rationale: '<b>x</b> see https://evil.example' }))

    expect(screen.getByText('<b>x</b> see https://evil.example')).toBeTruthy()
    expect(container.querySelector('b')).toBeNull()
    expect(container.querySelector('a[href*="evil.example"]')).toBeNull()
  })
})
