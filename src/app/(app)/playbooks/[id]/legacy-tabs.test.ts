import { beforeEach, describe, expect, it, vi } from 'vitest'

const redirect = vi.fn()

vi.mock('@/shared/i18n/navigation', () => ({ redirect }))

const pages = {
  steps: (await import('./steps/page')).default,
  script: (await import('./script/page')).default,
  machines: (await import('./machines/page')).default,
}

describe('the playbook tabs that were folded away', () => {
  beforeEach(() => redirect.mockClear())

  it.each([
    ['steps', '/playbooks/pb%201'],
    ['script', '/playbooks/pb%201?view=script'],
    ['machines', '/playbooks/pb%201/activity'],
  ] as const)('sends an old /%s link to where that content lives now', async (tab, target) => {
    await pages[tab]({ params: Promise.resolve({ id: 'pb 1' }) })
    expect(redirect).toHaveBeenCalledExactlyOnceWith(target)
  })
})
