import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { StepResponse } from '../api/types'
import { ReadOnlyStep } from './read-only-step'
import { renderWithProviders } from './test-harness'

const step: StepResponse = {
  index: 2,
  hash_id: '9f2c1ab4d5e6f70811223344',
  payload: { module: 'package', name: 'nginx', state: 'present' },
  context: {},
}

describe('ReadOnlyStep collapsible', () => {
  it('hides the body behind a toggle whose accessible name carries no hash', async () => {
    renderWithProviders(<ReadOnlyStep step={step} disclosure="collapsible" />)

    const toggle = screen.getByRole('button')
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(toggle.getAttribute('aria-controls')).not.toBeNull()
    expect(toggle).toHaveAccessibleName(expect.not.stringContaining('9f2c1ab') as unknown as string)
    expect(screen.queryByRole('term')).toBeNull()

    await userEvent.click(toggle)

    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getAllByRole('term').length).toBeGreaterThan(0)
  })

  it('shows the 12-character hash prefix outside the toggle, with the full hash in title', () => {
    renderWithProviders(<ReadOnlyStep step={step} disclosure="collapsible" />)

    const hash = screen.getByTitle(step.hash_id)
    expect(hash).toHaveTextContent('9f2c1ab4d5e6')
    expect(hash.closest('button')).toBeNull()
  })
})

describe('ReadOnlyStep expanded', () => {
  it('renders the body with no toggle at all', () => {
    renderWithProviders(<ReadOnlyStep step={step} disclosure="expanded" />)

    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getAllByRole('term').length).toBeGreaterThan(0)
  })
})
