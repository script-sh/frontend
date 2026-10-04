import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { type ReactNode, useState } from 'react'
import { describe, expect, it } from 'vitest'
import { moveStep, newStepDraft, type StepDraft } from '../model/step-draft'
import { StepList } from './step-list'
import { renderWithProviders } from './test-harness'

function named(name: string): StepDraft {
  const step = newStepDraft('package')
  return { ...step, payload: { module: 'package', name, state: 'present' } }
}

function Harness(): ReactNode {
  const [steps, setSteps] = useState<StepDraft[]>([named('one'), named('two'), named('three')])

  return (
    <StepList
      steps={steps}
      issues={new Map()}
      dispatch={(action) => {
        if (action.type !== 'moveStep') return
        setSteps((current) =>
          moveStep(
            current,
            current.findIndex((step) => step.key === action.key),
            action.to,
          ),
        )
      }}
    />
  )
}

function stepNames(): string[] {
  return screen
    .getAllByRole('listitem')
    .map((row) => within(row).getByLabelText('Package name').getAttribute('value') ?? '')
}

describe('StepList reordering by menu', () => {
  it('offers no move up on the first row', async () => {
    renderWithProviders(<Harness />)

    await userEvent.click(screen.getAllByRole('button', { name: 'Step actions' })[0] as HTMLElement)

    expect(screen.queryByRole('menuitem', { name: 'Move up' })).toBeNull()
    expect(screen.getByRole('menuitem', { name: 'Move down' })).toBeInTheDocument()
  })

  it('reorders and announces the move', async () => {
    renderWithProviders(<Harness />)

    await userEvent.click(screen.getAllByRole('button', { name: 'Step actions' })[0] as HTMLElement)
    await userEvent.click(screen.getByRole('menuitem', { name: 'Move down' }))

    expect(stepNames()).toEqual(['two', 'one', 'three'])
    expect(screen.getByText('Moved to position 2 of 3')).toBeInTheDocument()
  })
})
