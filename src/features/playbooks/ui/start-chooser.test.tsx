import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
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

describe('starting a new playbook', () => {
  it('asks how to start before showing any editor field', async () => {
    renderWithProviders(<PlaybookEditor mode="create" />)

    expect(await screen.findByRole('button', { name: /Blank playbook/ })).toBeInTheDocument()
    expect(screen.queryByLabelText('Title')).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /Blank playbook/ }))

    expect(screen.getByLabelText('Title')).toBeInTheDocument()
  })

  it('offers describing it only when a provider can write the draft', async () => {
    renderWithProviders(<PlaybookEditor mode="create" />)

    await screen.findByRole('button', { name: /Blank playbook/ })
    expect(screen.queryByRole('button', { name: /Chat with AI/ })).not.toBeInTheDocument()
  })

  it('opens the assistant in playbook mode from the AI option', async () => {
    vi.mocked(getGenerationStatus).mockResolvedValue({
      available: true,
      daily_limit: null,
      used: null,
      source: 'workspace',
      model: 'test',
    })
    renderWithProviders(<PlaybookEditor mode="create" />)

    await userEvent.click(await screen.findByRole('button', { name: /Chat with AI/ }))

    expect(push).toHaveBeenCalledWith('/assistant/playbook')
    expect(screen.queryByLabelText('Message')).not.toBeInTheDocument()
  })

  it('includes the Compose catalog in the template gallery', async () => {
    renderWithProviders(<PlaybookEditor mode="create" />)
    await userEvent.click(await screen.findByRole('button', { name: /From a template/ }))

    const cards = within(screen.getByRole('list')).getAllByRole('listitem')
    expect(cards).toHaveLength(20)
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search templates' }), 'prometheus')
    await userEvent.click(screen.getByRole('button', { name: /Prometheus and Grafana/ }))
    expect(screen.getByLabelText('Title')).toHaveValue('Prometheus and Grafana')
  })
})
