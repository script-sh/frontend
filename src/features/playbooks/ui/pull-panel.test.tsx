import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { PullPanel, type PullPanelProps } from './pull-panel'
import { renderWithProviders } from './test-harness'

const BASE: PullPanelProps = {
  playbookId: 'pb-1',
  versionId: 'v-9',
  pullable: true,
  revokedAt: null,
  visibility: 'public',
  latestLinkEnabled: false,
}

function show(overrides: Partial<PullPanelProps> = {}): void {
  renderWithProviders(<PullPanel {...BASE} {...overrides} />)
}

function commandText(): string {
  const code = document.querySelector('code')
  return code?.textContent ?? ''
}

describe('what the panel refuses to offer', () => {
  it('reads as revoked when the version is both revoked and unchecked', () => {
    show({ revokedAt: '2026-03-03T00:00:00Z', pullable: false })

    expect(screen.getByText('This link is dead')).toBeInTheDocument()
    expect(screen.queryByText('Nothing to serve yet')).not.toBeInTheDocument()
  })

  it('prints no command at all for a version that predates the gate', () => {
    show({ pullable: false })

    expect(screen.getByText('Nothing to serve yet')).toBeInTheDocument()
    expect(document.body.textContent).not.toContain('curl')
  })
})

describe('what it offers anyway', () => {
  it('still prints the command for a private playbook, with the notice beside it', () => {
    show({ visibility: 'private' })

    expect(commandText()).toContain('curl')
    expect(commandText()).toContain('/pull/v-9')
    expect(screen.getByText(/answers 404 for everyone/)).toBeInTheDocument()
  })

  it('builds the URL from the API origin, not from the page origin', () => {
    show()

    expect(commandText()).toContain('http://localhost:8000/pull/v-9')
    expect(commandText()).not.toContain(window.location.origin)
  })
})

describe('the pinned/latest switch', () => {
  it('is absent while the moving link is off', () => {
    show()

    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument()
  })

  it('is absent on a private playbook even when the flag is on', () => {
    show({ latestLinkEnabled: true, visibility: 'private' })

    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument()
  })

  it('swaps the version id for the playbook id when latest is chosen', async () => {
    show({ latestLinkEnabled: true })
    expect(commandText()).toContain('/pull/v-9')

    await userEvent.click(screen.getByRole('radio', { name: 'Always latest' }))

    expect(commandText()).toContain('/pull/pb-1')
    expect(commandText()).not.toContain('/pull/v-9')
  })
})
