import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getAnalysis, postAnalysis } from '../api/analysis'
import type { AnalysisResponse } from '../api/types'
import { AnalysisPanel } from './analysis-panel'
import { renderWithProviders } from './test-harness'

vi.mock('../api/analysis', () => ({ getAnalysis: vi.fn(), postAnalysis: vi.fn() }))

function analysis(overrides: Partial<AnalysisResponse>): AnalysisResponse {
  return {
    status: 'completed',
    verdict: 'high',
    risk_score: 70,
    summary: 'Turns the firewall off.',
    findings: [
      { step_index: 1, severity: 'high', category: 'network', message: 'Turns the firewall off.' },
    ],
    analyzer: 'offline-rules-v1',
    ...overrides,
  }
}

const BLANK = { verdict: null, risk_score: null, summary: null, findings: [], analyzer: null }

afterEach(() => {
  vi.resetAllMocks()
})

describe('the safety review', () => {
  it('renders nothing at all without an analyzer', async () => {
    vi.mocked(getAnalysis).mockResolvedValue(analysis({ status: 'unavailable', ...BLANK }))
    const { container } = renderWithProviders(
      <div>
        <AnalysisPanel versionId="v-1" />
        <p>beside</p>
      </div>,
    )

    await vi.waitFor(() => expect(getAnalysis).toHaveBeenCalled())
    await act(async () => {
      await vi.mocked(getAnalysis).mock.results[0]?.value
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    expect(container.textContent).toBe('beside')
  })

  it('keeps asking while pending and then shows the verdict on the step it names', async () => {
    vi.mocked(getAnalysis)
      .mockResolvedValueOnce(analysis({ status: 'pending', ...BLANK }))
      .mockResolvedValue(analysis({}))
    renderWithProviders(<AnalysisPanel versionId="v-1" />)

    expect(await screen.findByText(/Reviewing what this version means to do/)).toBeInTheDocument()
    expect(screen.queryByRole('button')).toBeNull()
    expect(await screen.findByText('risk 70 / 100', {}, { timeout: 4000 })).toBeInTheDocument()
    expect(screen.getAllByText('High')).toHaveLength(2)
    expect(screen.getByText('Step 2')).toBeInTheDocument()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('offers to run a failed review again and shows it pending', async () => {
    vi.mocked(getAnalysis).mockResolvedValue(analysis({ status: 'failed', ...BLANK }))
    vi.mocked(postAnalysis).mockResolvedValue(analysis({ status: 'pending', ...BLANK }))
    renderWithProviders(<AnalysisPanel versionId="v-1" />)

    await userEvent.click(await screen.findByRole('button', { name: 'Review again' }))

    expect(await screen.findByText(/Reviewing what this version means to do/)).toBeInTheDocument()
    expect(postAnalysis).toHaveBeenCalledExactlyOnceWith('v-1')
  })
})
