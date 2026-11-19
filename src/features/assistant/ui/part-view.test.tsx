import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '@/shared/lib/test/render-with-providers'
import { EMPTY_PARTS, type HeldPart, mergeParts } from '../model/chat-parts'
import { rawPart } from '../model/part-fixtures'
import { PartView } from './part-view'

vi.mock('@/features/workspaces', () => ({
  useCurrentWorkspace: () => ({ current: { id: 'w' }, workspaces: [{ id: 'w' }] }),
  useSwitchWorkspace: () => vi.fn(),
}))

vi.mock('@/shared/i18n/navigation', async (original) => ({
  ...(await original<typeof import('@/shared/i18n/navigation')>()),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}))

vi.mock('../model/use-assistant', () => ({
  useAssistantState: () => ({ data: undefined }),
}))

const HOSTILE = '<b>x</b> https://evil.example javascript:alert(1)'

function held(raw: ReturnType<typeof rawPart>): HeldPart {
  const part = mergeParts(EMPTY_PARTS, [raw], 'stream').parts[0]
  if (part === undefined) throw new Error('no part')
  return part
}

function show(raw: ReturnType<typeof rawPart>) {
  return renderWithProviders(<PartView part={held(raw)} workspaceId="w" manager={false} />)
}

describe('untrusted text', () => {
  it.each([
    ['an answer', rawPart({ seq: 1, body: { schema: 1, text: HOSTILE } })],
    [
      'a person message',
      rawPart({ seq: 1, role: 'person', agent: null, body: { schema: 1, text: HOSTILE } }),
    ],
    [
      'a handoff task',
      rawPart({
        seq: 1,
        kind: 'handoff',
        body: { schema: 1, to: 'fleet', task: HOSTILE },
      }),
    ],
    [
      'a tool input',
      rawPart({
        seq: 1,
        kind: 'tool',
        body: { schema: 1, capability: 'list_machines', input: { q: HOSTILE }, outcome: 'ok' },
      }),
    ],
  ])('renders %s as characters, with no element, no anchor', (_name, raw) => {
    const { container } = show(raw)
    expect(container.querySelector('b')).toBeNull()
    expect(container.querySelector('a')).toBeNull()
    expect(container.textContent).toContain('https://evil.example')
    expect(container.textContent).toContain('javascript:alert(1)')
  })

  it('renders a navigate label as a button text, and a refused destination as plain text', () => {
    const ok = show(
      rawPart({
        seq: 1,
        kind: 'navigate',
        body: {
          schema: 1,
          destination: 'new_playbook',
          params: {},
          label: HOSTILE,
        },
      }),
    )
    expect(ok.container.querySelector('b')).toBeNull()
    expect(screen.getByRole('button').textContent).toBe(HOSTILE)
    ok.unmount()

    const refused = show(
      rawPart({
        seq: 2,
        kind: 'navigate',
        body: { schema: 1, destination: 'https://evil.example', params: {}, label: HOSTILE },
      }),
    )
    expect(refused.container.querySelector('a, button')).toBeNull()
    expect(refused.container.textContent).toContain('cannot be opened')
  })
})
