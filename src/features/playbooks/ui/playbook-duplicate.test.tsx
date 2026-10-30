import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '@/shared/i18n/messages/en.json'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { getPlaybook } from '../api/get-playbook'
import { playbookResponse } from '../model/draft-fixtures'
import { __resetDraftStorageForTests } from '../model/draft-storage'
import { PlaybookEditor } from './playbook-editor'

vi.mock('../api/get-playbook', () => ({ getPlaybook: vi.fn() }))
vi.mock('@/shared/i18n/navigation', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  useRouter: () => ({ replace: () => undefined, push: () => undefined, refresh: () => undefined }),
}))

beforeEach(() => {
  localStorage.clear()
  __resetDraftStorageForTests()
})

describe('duplicating a playbook', () => {
  it('fills the new editor even when the source is already cached from the page left behind', async () => {
    const source = playbookResponse(4)
    vi.mocked(getPlaybook).mockResolvedValue(source)
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    client.setQueryData(queryKeys.playbook('pb-1'), source)

    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <QueryClientProvider client={client}>
          <PlaybookEditor mode="create" seedFrom="pb-1" />
        </QueryClientProvider>
      </NextIntlClientProvider>,
    )

    await waitFor(() =>
      expect(screen.getByLabelText('Title')).toHaveValue(`${source.title} (copy)`),
    )
    expect(screen.getByLabelText('Package name')).toHaveValue('nginx')
  })
})
