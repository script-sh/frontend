import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { PullPanel, type PullPanelProps } from './pull-panel'
import { renderWithProviders } from './test-harness'

const BASE: PullPanelProps = {
  playbookId: 'pb-1',
  versionId: 'v-9',
  playbookShortId: 'PbShort1',
  versionShortId: 'VShort99',
  offerLatest: true,
  pullable: true,
  revokedAt: null,
  visibility: 'public',
  latestLinkEnabled: true,
  targets: ['ubuntu'],
  requiredVariables: [],
  modules: ['directory'],
}

function show(overrides: Partial<PullPanelProps> = {}): void {
  renderWithProviders(<PullPanel {...BASE} {...overrides} />)
}

function shown(): string[] {
  return Array.from(document.querySelectorAll('pre')).map((pre) => pre.textContent ?? '')
}

describe('what the panel refuses to offer', () => {
  it('prints no command at all for a revoked or an unchecked version', () => {
    show({ revokedAt: '2026-03-03T00:00:00Z', pullable: false })
    expect(screen.getByText('This link is dead')).toBeInTheDocument()
    expect(document.body.textContent).not.toMatch(/curl|scriptsh run/)
  })

  it('never shows a curl line for a private playbook, pinned or latest', async () => {
    show({ visibility: 'private' })
    expect(shown()).toEqual(['scriptsh run VShort99'])
    expect(document.body.innerHTML).not.toContain('curl')

    await userEvent.click(screen.getByRole('radio', { name: 'Always latest' }))

    expect(shown()).toEqual(['scriptsh run PbShort1'])
    expect(document.body.innerHTML).not.toContain('curl')
  })
})

async function expectEachCopyMatchesItsBlock(user: ReturnType<typeof userEvent.setup>) {
  const buttons = screen.getAllByRole('button', { name: 'Copy the command' })
  expect(buttons).toHaveLength(2)
  for (const [index, button] of buttons.entries()) {
    await user.click(button)
    expect(await navigator.clipboard.readText()).toBe(shown()[index])
  }
}

describe('copying', () => {
  it('copies exactly the command on screen, with the root toggle on and then off', async () => {
    const user = userEvent.setup()
    show({ modules: ['package'] })
    expect(shown()[0]).toBe('scriptsh run VShort99 --sudo')
    await expectEachCopyMatchesItsBlock(user)

    await user.click(screen.getByLabelText('Run as root'))

    expect(shown()[0]).toBe('scriptsh run VShort99')
    await expectEachCopyMatchesItsBlock(user)
  })
})
