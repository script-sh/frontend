import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useWorkspaceRole } from '@/features/workspaces'
import { ApiError } from '@/shared/lib/http/api-error'
import { renderWithProviders } from '@/shared/lib/test/render-with-providers'
import {
  type ChangeRequestDetail,
  decideChangeRequest,
  getChangeRequest,
} from '../api/change-requests'
import { ChangeRequestCard } from './request-card'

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
  decideChangeRequest: vi.fn(),
}))

const step = {
  index: 0,
  hash_id: 'h1',
  payload: { module: 'package' as const, name: 'nginx', state: 'present' as const },
  context: {},
}

function steps(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    ...step,
    index,
    hash_id: `h${index}`,
    payload: { module: 'package' as const, name: `pkg-${index}`, state: 'present' as const },
  }))
}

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
      {
        ...step,
        index: 1,
        hash_id: 'h2',
        payload: { module: 'package', name: 'jq', state: 'present' as const },
      },
    ],
    jobs: [],
    requested_for: null,
    confirm_phrase: null,
    provenance: null,
    ...overrides,
  } as ChangeRequestDetail
}

async function shown(role: 'admin' | 'editor', value: ChangeRequestDetail, compact = false) {
  vi.mocked(useWorkspaceRole).mockReturnValue(role)
  vi.mocked(getChangeRequest).mockResolvedValue(value)
  renderWithProviders(<ChangeRequestCard id="cr-1" compact={compact} />)
  await screen.findByText('Add jq.')
}

afterEach(() => {
  vi.resetAllMocks()
})

describe('the change-request card', () => {
  it('hides Approve and Reject from someone the server would not let decide', async () => {
    await shown('editor', detail())
    expect(screen.queryByRole('button', { name: 'Approve and publish' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Reject' })).toBeNull()
    expect(screen.getByText('Waiting for an admin to decide.')).toBeTruthy()
  })

  it('offers Approve and Reject to an admin on a small pending request', async () => {
    await shown('admin', detail())
    expect(screen.getByRole('button', { name: 'Approve and publish' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Reject' })).toBeTruthy()
  })

  it('judges the larger side: 31 base steps and one proposed still shows counts and no decision', async () => {
    await shown('admin', detail({ baseSteps: steps(31), proposedSteps: steps(1) }))
    expect(screen.queryByRole('button', { name: 'Approve and publish' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Reject' })).toBeNull()
    expect(screen.getByText('30 steps removed')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Open request' }).getAttribute('href')).toContain(
      'cr-1',
    )
  })

  it('decides inline at exactly 30 steps', async () => {
    await shown('admin', detail({ baseSteps: steps(30), proposedSteps: steps(30) }))
    expect(screen.getByRole('button', { name: 'Approve and publish' })).toBeTruthy()
  })

  it.each(['approved', 'rejected', 'withdrawn', 'superseded'] as const)(
    'a %s request shows its state and no buttons',
    async (state) => {
      await shown('admin', detail({ state, version_id: state === 'approved' ? 'v-2' : null }))
      expect(screen.queryByRole('button', { name: 'Approve and publish' })).toBeNull()
      expect(screen.queryByRole('button', { name: 'Reject' })).toBeNull()
      expect(screen.getAllByText(new RegExp(`^${state}$`, 'i')).length).toBeGreaterThan(0)
      expect(screen.queryByText('Open the version it became') !== null).toBe(state === 'approved')
    },
  )

  it('shows a create with its title and Approve and create', async () => {
    await shown(
      'admin',
      detail({
        kind: 'create',
        title: 'Brand new',
        playbook_title: 'Brand new',
        playbook_id: null,
        base_version_id: null,
        baseTargets: null,
        baseSteps: null,
      }),
    )
    expect(screen.getByText('Brand new')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Approve and create' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Approve and publish' })).toBeNull()
  })

  it('explains a 409 stale approval and keeps only Reject', async () => {
    await shown('admin', detail())
    vi.mocked(decideChangeRequest).mockRejectedValue(
      new ApiError({ status: 409, code: 'change_request_stale', message: 'stale' }),
    )
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Approve and publish' }))
    await user.click(
      await screen.findByRole('button', { name: 'Approve and publish', hidden: false }),
    )
    expect(await screen.findByText(/got a newer version since this was proposed/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Approve and publish' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Reject' })).toBeTruthy()
  })

  it('collapses the diff to a list of changed steps only when compact', async () => {
    await shown('admin', detail(), true)
    expect(screen.getByText(/package · jq/)).toBeTruthy()
    expect(screen.queryByText(/package · nginx/)).toBeNull()
  })
})
