import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import { type ReactNode, StrictMode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '@/shared/i18n/messages/en.json'
import { ApiError } from '@/shared/lib/http/api-error'
import { apiJson, apiText } from '@/shared/lib/http/client'
import { FirstServerOffer } from '../app-shell/first-server-offer'
import { ARRIVAL_POLL_MS, FirstServer } from './first-server'

const replace = vi.fn()
const push = vi.fn()
let pathname = '/connect'

vi.mock('@/shared/i18n/navigation', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  useRouter: () => ({ replace, push, refresh: vi.fn() }),
  usePathname: () => pathname,
}))
vi.mock('@/features/session', () => ({
  useSession: () => ({ status: 'authenticated', user: { id: 41 } }),
}))
vi.mock('@/shared/lib/http/client', () => ({
  apiJson: vi.fn(),
  apiText: vi.fn(),
  apiVoid: vi.fn(),
  apiUpload: vi.fn(),
  apiStream: vi.fn(),
}))

const SECRET = 'ssmt_s3cr3t-onboarding-value'
const WORKSPACE = {
  id: 'ws-1',
  kind: 'personal',
  name: 'mine',
  role: 'owner',
  member_count: 1,
  created_at: '2026-11-01T00:00:00Z',
}
const MACHINE = {
  id: 'm-1',
  workspace_id: 'ws-1',
  name: 'web-1',
  labels: {},
  os: 'debian 12',
  arch: 'amd64',
  agent_version: '1',
  enrolled_at: '2026-11-23T10:00:00Z',
  last_seen_at: '2026-11-23T10:00:00Z',
  online: true,
  revoked_at: null,
  token: { id: 77, name: 'Onboarding' },
  playbooks: [],
}

let fleet: unknown[] = []
const calls: { path: string; method: string }[] = []

function route(req: { path: string; method?: string }): unknown {
  calls.push({ path: req.path, method: req.method ?? 'GET' })
  if (req.path === '/workspaces') return { items: [WORKSPACE] }
  if (req.path.endsWith('/machine-tokens/onboarding')) return { id: 77, token: SECRET }
  if (req.path.startsWith('/workspaces/ws-1/machines')) return { items: fleet, total: fleet.length }
  if (req.path === '/machines/m-1') return { ...MACHINE, facts: null }
  if (req.path === '/signing-key') return { enabled: true, key_id: 'ABCDEF', public_key: 'RW' }
  throw new Error(`unexpected ${req.path}`)
}

const mints = () => calls.filter((call) => call.path.endsWith('/onboarding')).length
const fleetPolls = () =>
  calls.filter((call) => call.path.startsWith('/workspaces/ws-1/machines')).length

function show(client: QueryClient, ui: ReactNode = <FirstServer />) {
  return render(
    <StrictMode>
      <NextIntlClientProvider locale="en" messages={messages}>
        <QueryClientProvider client={client}>{ui}</QueryClientProvider>
      </NextIntlClientProvider>
    </StrictMode>,
  )
}

const newClient = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  fleet = []
  calls.length = 0
  pathname = '/connect'
  vi.mocked(apiJson).mockImplementation(async (req) => route(req) as never)
  vi.mocked(apiText).mockResolvedValue('#!/bin/sh\nmain() { :; }\nmain "$@"\n')
})

afterEach(() => {
  vi.useRealTimers()
  vi.resetAllMocks()
  localStorage.clear()
  sessionStorage.clear()
})

describe('the onboarding token', () => {
  it('is minted once per visit, through StrictMode and re-renders', async () => {
    const client = newClient()
    const view = show(client)
    await screen.findByText(/install\.sh/)
    view.rerender(
      <StrictMode>
        <NextIntlClientProvider locale="en" messages={messages}>
          <QueryClientProvider client={client}>
            <FirstServer />
          </QueryClientProvider>
        </NextIntlClientProvider>
      </StrictMode>,
    )
    await act(() => vi.advanceTimersByTimeAsync(ARRIVAL_POLL_MS * 2))

    expect(mints()).toBe(1)
  })

  it('never reaches storage, and leaves no copy in the cache once the page is gone', async () => {
    const client = newClient()
    const view = show(client)
    await screen.findByText(new RegExp(SECRET))

    const stored = [
      ...Object.values({ ...localStorage }),
      ...Object.values({ ...sessionStorage }),
      window.location.href,
    ].join('\n')
    expect(stored).not.toContain(SECRET)

    view.unmount()
    await act(() => vi.advanceTimersByTimeAsync(10))
    expect(
      JSON.stringify(
        client
          .getMutationCache()
          .getAll()
          .map((m) => m.state.data),
      ),
    ).not.toContain(SECRET)
  })
})

describe('the command', () => {
  it.each([
    [
      'answers 404 # not configured',
      () => Promise.reject(new ApiError({ status: 404, code: 'unknown', message: '' })),
    ],
    ['answers something that is not a script', () => Promise.resolve('<html></html>')],
  ])('shows no one-liner when the installer %s', async (_, answer) => {
    vi.mocked(apiText).mockImplementation(answer)
    show(newClient())

    await screen.findByText(/--key-id ABCDEF --token-stdin/)
    expect(document.body.textContent).not.toContain('install.sh')
  })
})

describe('waiting for the server', () => {
  it('stops polling once the machine enrolled by this token arrives', async () => {
    show(newClient())
    await screen.findByText('Waiting for your server…')
    fleet = [{ ...MACHINE, id: 'm-old', token: { id: 12, name: 'Old' } }]
    await act(() => vi.advanceTimersByTimeAsync(ARRIVAL_POLL_MS))
    expect(screen.getByText('Waiting for your server…')).toBeInTheDocument()

    fleet = [...fleet, MACHINE]
    await act(() => vi.advanceTimersByTimeAsync(ARRIVAL_POLL_MS))
    await screen.findByText('web-1 is connected')
    const settled = fleetPolls()

    await act(() => vi.advanceTimersByTimeAsync(ARRIVAL_POLL_MS * 5))
    expect(fleetPolls()).toBe(settled)
  })

  it('stops polling when the page is left', async () => {
    const view = show(newClient())
    await screen.findByText('Waiting for your server…')
    await act(() => vi.advanceTimersByTimeAsync(ARRIVAL_POLL_MS))
    view.unmount()
    const settled = fleetPolls()

    await act(() => vi.advanceTimersByTimeAsync(ARRIVAL_POLL_MS * 5))
    expect(fleetPolls()).toBe(settled)
  })
})

describe('Skip for now', () => {
  it('is remembered, so landing on the assistant never sends the person back here', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    const view = show(newClient())
    await user.click(screen.getByRole('button', { name: 'Skip for now' }))
    expect(push).toHaveBeenCalledWith('/')
    view.unmount()

    pathname = '/'
    show(newClient(), <FirstServerOffer userId={41} machines={false} />)
    show(newClient(), <FirstServerOffer userId={42} machines={false} />)

    expect(replace).toHaveBeenCalledTimes(1)
  })
})
