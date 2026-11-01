import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import { createElement, type ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getPlaybook } from '../api/get-playbook'
import { getVersion } from '../api/get-version'
import type { VersionResponse } from '../api/types'
import { playbookResponse, stepResponse } from './draft-fixtures'
import { __resetDraftStorageForTests } from './draft-storage'
import { useVersion } from './use-version'

vi.mock('../api/get-version', () => ({ getVersion: vi.fn() }))
vi.mock('../api/get-playbook', () => ({ getPlaybook: vi.fn() }))
vi.mock('@/shared/i18n/navigation', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  useRouter: () => ({ replace: () => undefined, push: () => undefined, refresh: () => undefined }),
}))

const OLD_VERSION: VersionResponse = {
  id: 'v-1',
  playbook_id: 'pb-1',
  version_number: 1,
  targets: ['ubuntu'],
  context: {},
  revoked_at: null,
  restored_from_version_id: null,
  pullable: true,
  pulls: { count: 0, last_pulled_at: null },
  required_variables: [],
  created_at: '2026-01-01T00:00:00Z',
  steps: [stepResponse(0, { module: 'package', name: 'from-version-1', state: 'present' })],
}

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return createElement(QueryClientProvider, { client }, children)
}

beforeEach(() => {
  localStorage.clear()
  __resetDraftStorageForTests()
  vi.mocked(getVersion).mockResolvedValue(OLD_VERSION)
  vi.mocked(getPlaybook).mockResolvedValue(playbookResponse(7))
})

describe('use as a base', () => {
  it("stamps the playbook's current version, not the version the steps came from", async () => {
    const { result } = renderHook(() => useVersion('v-1'), { wrapper })
    await vi.waitFor(() => expect(result.current.version).toBeDefined())

    await act(async () => {
      result.current.useAsBase()
    })
    await vi.waitFor(() => expect(localStorage.getItem('sh:draft:pb-1')).not.toBeNull())

    const envelope = JSON.parse(localStorage.getItem('sh:draft:pb-1') ?? '{}') as {
      baseVersionNumber: number
      steps: { payload: { name?: string } }[]
    }

    expect(envelope.baseVersionNumber).toBe(7)
    expect(envelope.steps[0]?.payload.name).toBe('from-version-1')
  })
})
