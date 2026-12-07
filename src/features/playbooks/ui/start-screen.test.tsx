import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { clearAssistantStart, peekAssistantStart } from '@/shared/lib/assistant-handoff'
import { getGenerationStatus } from '../api/generate'
import { __resetDraftStorageForTests } from '../model/draft-storage'
import { PlaybookEditor } from './playbook-editor'
import { renderWithProviders } from './test-harness'

const push = vi.hoisted(() => vi.fn())
vi.mock('../api/get-playbook', () => ({ getPlaybook: vi.fn() }))
vi.mock('../api/generate', () => ({ getGenerationStatus: vi.fn(), postGenerate: vi.fn() }))
vi.mock('@/shared/i18n/navigation', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  useRouter: () => ({ replace: () => undefined, push, refresh: () => undefined }),
}))

beforeEach(() => {
  localStorage.clear()
  __resetDraftStorageForTests()
  push.mockClear()
  vi.mocked(getGenerationStatus).mockResolvedValue({
    available: false,
    daily_limit: 0,
    used: 0,
    source: 'platform',
    model: 'gpt-4o-mini',
  })
})

const available = {
  available: true,
  daily_limit: null,
  used: null,
  source: 'workspace' as const,
  model: 'test',
}

describe('starting a new playbook', () => {
  it('asks how to start before showing any editor field', async () => {
    renderWithProviders(<PlaybookEditor mode="create" />)

    await userEvent.click(await screen.findByRole('button', { name: 'Blank playbook' }))

    expect(screen.getByLabelText('Title')).toBeInTheDocument()
  })

  it('offers describing it only when a provider can write the draft', async () => {
    renderWithProviders(<PlaybookEditor mode="create" />)

    await screen.findByRole('button', { name: 'Blank playbook' })
    expect(screen.queryByRole('textbox', { name: 'Describe the server you need' })).toBeNull()
  })

  it('hands the description and the chosen systems to the assistant', async () => {
    vi.mocked(getGenerationStatus).mockResolvedValue(available)
    clearAssistantStart()
    renderWithProviders(<PlaybookEditor mode="create" />)

    const box = await screen.findByRole('textbox', { name: 'Describe the server you need' })
    await userEvent.type(box, '  Nginx proxy  ')
    await userEvent.click(screen.getByRole('button', { name: /Alpine/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Draft with the assistant' }))

    expect(push).toHaveBeenCalledWith('/assistant/playbook')
    expect(peekAssistantStart()).toEqual({ text: 'Nginx proxy', targets: ['ubuntu', 'debian'] })
  })

  it('opens the gallery on the template picked from the start screen', async () => {
    renderWithProviders(<PlaybookEditor mode="create" />)
    await userEvent.click(await screen.findByRole('tab', { name: 'Monitoring' }))
    await userEvent.click(screen.getByRole('button', { name: /Uptime Kuma/ }))

    const preview = screen.getByRole('complementary', { name: 'Preview of Uptime Kuma' })
    await userEvent.click(within(preview).getByRole('button', { name: 'Use this template' }))

    expect(screen.getByLabelText('Title')).toHaveValue('Uptime Kuma')
  })

  it('previews the first match while searching and never a template the search hides', async () => {
    renderWithProviders(<PlaybookEditor mode="create" />)
    await userEvent.click(await screen.findByRole('button', { name: /All templates/ }))
    await userEvent.click(screen.getByRole('button', { name: /Nginx web server/ }))
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search templates' }), 'prometheus')

    expect(
      screen.getByRole('complementary', { name: 'Preview of Prometheus and Grafana' }),
    ).toBeInTheDocument()
    expect(screen.getByText('GRAFANA_ADMIN_PASSWORD')).toBeInTheDocument()
  })
})
