import { screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getRuns } from '../api/list-runs'
import type { RunResponse } from '../api/types'
import { RecentRuns } from './recent-runs'
import { renderWithProviders } from './test-harness'

vi.mock('../api/list-runs', () => ({ getRuns: vi.fn(), RUN_HISTORY: 100 }))

function run(overrides: Partial<RunResponse>): RunResponse {
  return {
    id: 1,
    version_id: 'v-3',
    version_number: 3,
    status: 'ok',
    step: 4,
    total: 4,
    exit_code: 0,
    seconds: 12,
    os: 'debian-12',
    client_ip: '203.0.113.7',
    reported_at: new Date().toISOString(),
    drifted: [],
    unchecked: [],
    ...overrides,
  }
}

afterEach(() => {
  vi.resetAllMocks()
})

describe('recent runs', () => {
  it('names the step a failed run stopped at and links the version that ran', async () => {
    vi.mocked(getRuns).mockResolvedValue({
      items: [
        run({
          id: 2,
          status: 'failed',
          step: 2,
          total: 4,
          exit_code: 7,
          version_id: 'v-2',
          version_number: 2,
        }),
        run({ id: 1 }),
      ],
    })
    renderWithProviders(<RecentRuns playbookId="pb-1" />)

    expect(await screen.findByText('Stopped at step 2 of 4 · exit 7')).toBeInTheDocument()
    expect(screen.getByText('Finished · 4 steps')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Version 2' })).toHaveAttribute(
      'href',
      '/playbooks/pb-1/versions/v-2',
    )
    expect(screen.getAllByText(/from 203\.0\.113\.7/)).toHaveLength(2)
  })

  it('says how to get runs when there are none', async () => {
    vi.mocked(getRuns).mockResolvedValue({ items: [] })
    renderWithProviders(<RecentRuns playbookId="pb-1" />)

    expect(await screen.findByText(/No runs reported yet/)).toBeInTheDocument()
  })
})
