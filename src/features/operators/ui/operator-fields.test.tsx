import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '@/shared/lib/test/render-with-providers'
import { emptyForm } from '../model/operator-form'
import { OperatorFields } from './operator-fields'

describe('the operator fields', () => {
  it('opens the collapsed limits when the server blames one of them', () => {
    renderWithProviders(
      <OperatorFields
        form={emptyForm()}
        onChange={() => undefined}
        current={null}
        capabilities={[]}
        playbooks={[]}
        errors={{ limits: 'Input should be less than or equal to 500' }}
      />,
    )

    expect(screen.getByLabelText('Machines per request')).toBeTruthy()
    expect(screen.getByText('Input should be less than or equal to 500')).toBeTruthy()
  })
})
