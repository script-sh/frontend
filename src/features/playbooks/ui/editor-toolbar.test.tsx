import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { EditorToolbar } from './editor-toolbar'
import { renderWithProviders } from './test-harness'

function toolbar(overrides: { dirty?: boolean; publishing?: boolean; onPublish?: () => void }) {
  renderWithProviders(
    <EditorToolbar
      mode="edit"
      playbookId="pb-1"
      loadedTitle="Nginx on a fresh box"
      dirty={overrides.dirty ?? false}
      canDiscard={overrides.dirty ?? false}
      publishing={overrides.publishing ?? false}
      renaming={false}
      onPublish={overrides.onPublish ?? (() => undefined)}
      onRename={() => undefined}
      onDiscard={() => undefined}
    />,
  )
}

describe('EditorToolbar publish gating', () => {
  it('publishes when the editor matches the loaded snapshot', async () => {
    const onPublish = vi.fn()
    toolbar({ dirty: false, onPublish })

    const button = screen.getByRole('button', { name: 'Publish version' })
    expect(button).not.toHaveAttribute('aria-disabled')

    await userEvent.click(button)
    expect(onPublish).toHaveBeenCalledOnce()
  })

  it('swallows a second press while the mint is in flight', async () => {
    const onPublish = vi.fn()
    toolbar({ dirty: true, publishing: true, onPublish })

    const button = screen.getByRole('button', { name: 'Publishing' })
    expect(button).toHaveAttribute('aria-disabled', 'true')

    await userEvent.click(button)
    expect(onPublish).not.toHaveBeenCalled()
  })
})
