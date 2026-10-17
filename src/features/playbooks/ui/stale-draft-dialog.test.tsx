import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { StaleDraftDialog } from './stale-draft-dialog'
import { renderWithProviders } from './test-harness'

function dialog() {
  const onRestore = vi.fn()
  const onKeep = vi.fn()
  renderWithProviders(
    <StaleDraftDialog
      baseVersionNumber={1}
      currentVersionNumber={2}
      onRestore={onRestore}
      onKeep={onKeep}
    />,
  )
  return { onRestore, onKeep }
}

describe('StaleDraftDialog', () => {
  it('resolves Escape to keep, which sets the draft aside rather than dropping it', async () => {
    const { onRestore, onKeep } = dialog()

    await userEvent.keyboard('{Escape}')

    expect(onKeep).toHaveBeenCalledOnce()
    expect(onRestore).not.toHaveBeenCalled()
  })

  it('resolves Cancel to the same exit as Escape', async () => {
    const { onRestore, onKeep } = dialog()

    await userEvent.click(screen.getByRole('button', { name: 'Keep version 2' }))

    expect(onKeep).toHaveBeenCalledOnce()
    expect(onRestore).not.toHaveBeenCalled()
  })
})
