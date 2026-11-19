import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getInvitations, getMembers, getWorkspaces } from '../api/workspaces'
import { useWorkspaceAdmin } from './use-workspace-admin'
import { useSwitchWorkspace } from './use-workspaces'

vi.mock('@/features/session', () => ({
  useSession: () => ({ status: 'authenticated', user: { id: 7 } }),
}))
vi.mock('../api/workspaces', async (original) => ({
  ...(await original<typeof import('../api/workspaces')>()),
  getWorkspaces: vi.fn(),
  getMembers: vi.fn(),
  getInvitations: vi.fn(),
}))

function wrapperFor(client: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }): ReactNode {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>
  }
}

afterEach(() => {
  vi.resetAllMocks()
  localStorage.clear()
})

describe('the workspace admin queries', () => {
  it('asks a personal workspace for neither members nor invitations, even for its owner', async () => {
    const client = new QueryClient()
    vi.mocked(getWorkspaces).mockResolvedValue({ items: [] })

    renderHook(() => useWorkspaceAdmin('ws-personal', true, false), {
      wrapper: wrapperFor(client),
    })
    await waitFor(() => expect(getWorkspaces).toHaveBeenCalled())

    expect(getMembers).not.toHaveBeenCalled()
    expect(getInvitations).not.toHaveBeenCalled()
  })

  it('asks an organisation for members always and invitations only of a manager', async () => {
    vi.mocked(getWorkspaces).mockResolvedValue({ items: [] })
    vi.mocked(getMembers).mockResolvedValue({ items: [] })
    vi.mocked(getInvitations).mockResolvedValue({ items: [] })

    renderHook(() => useWorkspaceAdmin('ws-org-a', false, true), {
      wrapper: wrapperFor(new QueryClient()),
    })
    await waitFor(() => expect(getMembers).toHaveBeenCalledTimes(1))
    expect(getInvitations).not.toHaveBeenCalled()

    renderHook(() => useWorkspaceAdmin('ws-org-b', true, true), {
      wrapper: wrapperFor(new QueryClient()),
    })
    await waitFor(() => expect(getInvitations).toHaveBeenCalledTimes(1))
  })
})

describe('switching workspace', () => {
  it('remembers the workspace and drops the playbook lists of the one it left', () => {
    const client = new QueryClient()
    vi.mocked(getWorkspaces).mockResolvedValue({ items: [] })
    const invalidate = vi.spyOn(client, 'invalidateQueries')

    const { result } = renderHook(() => useSwitchWorkspace(), { wrapper: wrapperFor(client) })
    result.current('ws-org-a')

    expect(localStorage.getItem('sh:workspace:7')).toBe('ws-org-a')
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['playbooks'] })
  })
})
