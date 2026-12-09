import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { OsTargetValue } from '../api/types'
import { TargetChips } from './os-target-field'
import { renderWithProviders } from './test-harness'

function show(value: OsTargetValue[]) {
  const onChange = vi.fn<(value: OsTargetValue[]) => void>()
  renderWithProviders(<TargetChips value={value} label="Runs on" onChange={onChange} />)
  return onChange
}

describe('TargetChips', () => {
  it('sends the set in canonical order whatever order it was clicked in', async () => {
    const onChange = show(['alpine'])
    await userEvent.click(screen.getByRole('button', { name: /Ubuntu/ }))
    expect(onChange).toHaveBeenLastCalledWith(['ubuntu', 'alpine'])
  })

  it('lets the last system be taken away, so the editor can say one is needed', async () => {
    const onChange = show(['debian'])
    await userEvent.click(screen.getByRole('button', { name: /Debian/ }))
    expect(onChange).toHaveBeenLastCalledWith([])
  })
})
