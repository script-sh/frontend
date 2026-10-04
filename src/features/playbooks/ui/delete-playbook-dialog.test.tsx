import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { DeletePlaybookDialog } from './delete-playbook-dialog'
import { renderWithProviders } from './test-harness'

const TITLE = 'Nginx on a fresh box'

async function typeConfirmation(typed: string, onConfirm: () => void) {
  renderWithProviders(
    <DeletePlaybookDialog
      open
      title={TITLE}
      busy={false}
      onOpenChange={() => undefined}
      onConfirm={onConfirm}
    />,
  )
  await userEvent.type(screen.getByLabelText('Type the title exactly to confirm'), typed)
  return screen.getByRole('button', { name: 'Delete' })
}

describe('DeletePlaybookDialog', () => {
  it('refuses a strict prefix of the title', async () => {
    const onConfirm = vi.fn()
    const button = await typeConfirmation('Nginx', onConfirm)

    expect(button).toHaveAttribute('aria-disabled', 'true')
    await userEvent.click(button)
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('accepts the exact title', async () => {
    const onConfirm = vi.fn()
    const button = await typeConfirmation(TITLE, onConfirm)

    expect(button).not.toHaveAttribute('aria-disabled')
    await userEvent.click(button)
    expect(onConfirm).toHaveBeenCalledWith(TITLE)
  })

  it('accepts the title with a trailing space, as the server does', async () => {
    const onConfirm = vi.fn()
    const button = await typeConfirmation(`${TITLE} `, onConfirm)

    expect(button).not.toHaveAttribute('aria-disabled')
    await userEvent.click(button)
    expect(onConfirm).toHaveBeenCalledWith(TITLE)
  })
})
