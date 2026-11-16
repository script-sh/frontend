import { cleanup, screen } from '@testing-library/react'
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
  targets: ['ubuntu'],
  requiredVariables: [],
  modules: ['directory'],
}

function show(overrides: Partial<PullPanelProps> = {}): void {
  renderWithProviders(<PullPanel {...BASE} {...overrides} />)
}

function commandText(): string {
  const codes = Array.from(document.querySelectorAll('code'))
  return codes.find((code) => code.textContent?.startsWith('curl '))?.textContent ?? ''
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
  it('offers a private playbook with the access-token header beside the plain command', () => {
    show({ visibility: 'private' })

    expect(commandText()).toContain('/pull/v-9')
    expect(
      screen.getByText(/Authorization: Bearer \$SCRIPTSH_TOKEN.*\/pull\/v-9 \| bash/),
    ).toBeInTheDocument()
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

describe('the Alpine precondition', () => {
  it('names the two packages a fresh Alpine lacks, above a command that is still the command', () => {
    show({ targets: ['alpine'] })
    expect(screen.getByText('apk add bash curl')).toBeInTheDocument()
    expect(commandText()).toContain('/pull/v-9')
  })

  it('is absent for a target that ships bash', () => {
    show({ targets: ['debian'] })
    expect(screen.queryByText('apk add bash curl')).not.toBeInTheDocument()
  })
})

describe('required variables', () => {
  it('lists each one to export first and leaves the copied command a plain fetch into bash', async () => {
    const user = userEvent.setup()
    show({ requiredVariables: ['API_TOKEN', 'DB_PASSWORD'] })

    expect(screen.getByText(/export API_TOKEN=/)).toBeInTheDocument()
    expect(screen.getByText(/export DB_PASSWORD=/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Copy' }))

    expect(await navigator.clipboard.readText()).toMatch(/^curl -fsSL \S+ \| bash$/)
  })
})

describe('reporting runs back', () => {
  it('is off until ticked, then sets the variable on the bash side of the pipe and remembers it', async () => {
    localStorage.clear()
    show()

    expect(commandText()).toBe('curl -fsSL http://localhost:8000/pull/v-9 | bash')

    await userEvent.click(screen.getByLabelText('Report runs back here'))

    expect(commandText()).toBe(
      'curl -fsSL http://localhost:8000/pull/v-9 | SCRIPTSH_REPORT=http://localhost:8000 bash',
    )
    expect(localStorage.getItem('sh:report-runs')).toBe('1')
  })
})

describe('a private playbook', () => {
  it('copies the command that can fetch it - with the token - and drops the header only when asked', async () => {
    localStorage.clear()
    show({ visibility: 'private' })

    expect(commandText()).toBe(
      'curl -fsSL -H "Authorization: Bearer $SCRIPTSH_TOKEN" http://localhost:8000/pull/v-9 | bash',
    )

    await userEvent.click(screen.getByLabelText('Use an access token'))

    expect(commandText()).toBe('curl -fsSL http://localhost:8000/pull/v-9 | bash')
  })

  it('forwards the token to the script when it reports, so the report is accepted', async () => {
    localStorage.clear()
    show({ visibility: 'private' })

    await userEvent.click(screen.getByLabelText('Report runs back here'))

    expect(commandText()).toMatch(
      /\| SCRIPTSH_REPORT=http:\/\/localhost:8000 SCRIPTSH_TOKEN="\$SCRIPTSH_TOKEN" bash$/,
    )
  })
})

describe('running as root', () => {
  it('offers a sudo form beside the command only when a step needs root', async () => {
    localStorage.clear()
    const user = userEvent.setup()
    show()
    expect(screen.queryByText(/must run as root/)).not.toBeInTheDocument()

    cleanup()
    show({ modules: ['directory', 'package'] })
    expect(screen.getByText(/must run as root/)).toBeInTheDocument()
    expect(commandText()).toBe('curl -fsSL http://localhost:8000/pull/v-9 | bash')
    await user.click(screen.getByRole('button', { name: 'Copy the command with sudo' }))
    expect(await navigator.clipboard.readText()).toBe(
      'curl -fsSL http://localhost:8000/pull/v-9 | sudo bash',
    )
  })
})
