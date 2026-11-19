import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { apiPaths } from '@/shared/config/api-paths'
import { readListFilter } from '../model/list-filter'
import { PlaybookFilters } from './playbook-filters'
import { renderWithProviders } from './test-harness'

const replace = vi.fn()

vi.mock('../api/tags', () => ({ getTags: () => Promise.resolve({ items: [] }) }))
vi.mock('@/shared/i18n/navigation', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  useRouter: () => ({ replace, push: () => undefined, refresh: () => undefined }),
}))

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
})

afterEach(() => {
  vi.useRealTimers()
  replace.mockReset()
})

function type(value: string): void {
  fireEvent.change(screen.getByRole('searchbox'), { target: { value } })
}

describe('the playbook search', () => {
  it('waits for a pause, then searches from the first page and keeps the tag', async () => {
    renderWithProviders(<PlaybookFilters filter={{ tag: 'web' }} />)

    type('ngin')
    await act(() => vi.advanceTimersByTimeAsync(200))
    expect(replace).not.toHaveBeenCalled()
    type('nginx')
    await act(() => vi.advanceTimersByTimeAsync(300))

    expect(replace).toHaveBeenCalledTimes(1)
    expect(replace).toHaveBeenCalledWith('/playbooks?q=nginx&tag=web')
  })

  it('never sends a blank query, which the API refuses with 422', async () => {
    renderWithProviders(<PlaybookFilters filter={{}} />)

    type('   ')
    await act(() => vi.advanceTimersByTimeAsync(500))

    expect(replace).not.toHaveBeenCalled()
    expect(readListFilter(new URLSearchParams('q=%20%20&tag='))).toEqual({
      q: undefined,
      tag: undefined,
    })
    expect(apiPaths.playbookList({ limit: 20, offset: 0, q: undefined })).not.toContain('q=')
  })
})
