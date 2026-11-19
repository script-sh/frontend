import { beforeEach, describe, expect, it, vi } from 'vitest'

const redirect = vi.fn()

vi.mock('@/shared/i18n/navigation', () => ({ redirect }))
vi.mock('@/widgets/assistant', () => ({ AssistantPage: () => null }))
vi.mock('next-intl/server', () => ({ getTranslations: async () => (key: string) => key }))

const { default: HomePage } = await import('./page')

const render = (query: Record<string, string | string[] | undefined>) =>
  HomePage({ searchParams: Promise.resolve(query) })

describe('the home page', () => {
  beforeEach(() => redirect.mockClear())

  it('redirects an old list bookmark and keeps its query', async () => {
    await render({ tag: 'web', page: '2' })
    expect(redirect).toHaveBeenCalledWith('/playbooks?tag=web&page=2')
  })

  it('opens the assistant on a bare address and ignores unrelated parameters', async () => {
    const bare = await render({})
    const tracked = await render({ utm_source: 'mail' })
    expect(redirect).not.toHaveBeenCalled()
    expect(bare).toMatchObject({ props: { sessionId: null } })
    expect(tracked).toMatchObject({ props: { sessionId: null } })
  })
})
