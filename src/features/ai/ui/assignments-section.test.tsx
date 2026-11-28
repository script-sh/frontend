import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/shared/lib/http/api-error'
import { apiJson } from '@/shared/lib/http/client'
import { renderWithProviders } from '@/shared/lib/test/render-with-providers'
import { deleteAssignment, getAssignments, getRoutes, putAssignment } from '../api/assignments'
import { getProviders, type Provider } from '../api/providers'
import { AssignmentsSection } from './assignments-section'

vi.mock('../api/assignments', async (original) => ({
  ...(await original<typeof import('../api/assignments')>()),
  getAssignments: vi.fn(),
  getRoutes: vi.fn(),
  putAssignment: vi.fn(),
  deleteAssignment: vi.fn(),
}))
vi.mock('@/shared/lib/http/client', async (original) => ({
  ...(await original<typeof import('@/shared/lib/http/client')>()),
  apiJson: vi.fn(),
}))
vi.mock('../api/providers', async (original) => ({
  ...(await original<typeof import('../api/providers')>()),
  getProviders: vi.fn(),
}))

function provider(overrides: Partial<Provider> = {}): Provider {
  return {
    id: 'p-1',
    kind: 'openrouter',
    funding: 'byok',
    name: 'Team',
    base_url: null,
    key_hint: 'wxyz',
    status: 'ok',
    last_error: null,
    last_error_at: null,
    last_used_at: null,
    last_tested_at: null,
    disabled: false,
    created_by: null,
    created_at: '2026-11-08T00:00:00Z',
    ...overrides,
  }
}

const assigned = {
  purpose: 'generate' as const,
  provider_id: 'p-1',
  provider_name: 'Team',
  kind: 'openrouter' as const,
  model: 'openai/gpt-4o-mini',
  max_output_tokens: 4096,
  input_usd_per_mtok: null,
  output_usd_per_mtok: null,
  usd_per_minute: null,
  updated_at: '2026-11-08T00:00:00Z',
}

beforeEach(() => {
  vi.mocked(getAssignments).mockResolvedValue({ items: [] })
  vi.mocked(getRoutes).mockResolvedValue({ items: [] })
  vi.mocked(getProviders).mockResolvedValue({ items: [provider()] })
})

afterEach(() => {
  vi.resetAllMocks()
})

describe('choosing a model per purpose', () => {
  it('still lets an admin leave a disabled provider when no other is enabled', async () => {
    vi.mocked(getProviders).mockResolvedValue({ items: [provider({ disabled: true })] })
    vi.mocked(getAssignments).mockResolvedValue({ items: [assigned] })
    vi.mocked(deleteAssignment).mockResolvedValue(undefined)
    renderWithProviders(<AssignmentsSection workspaceId="ws-1" />)

    await userEvent.click(await screen.findByRole('button', { name: 'Stop using this provider' }))

    await waitFor(() => expect(deleteAssignment).toHaveBeenCalledWith('ws-1', 'generate'))
  })

  it('saves the provider it displays when the assigned one was disabled', async () => {
    vi.mocked(getProviders).mockResolvedValue({
      items: [provider({ disabled: true }), provider({ id: 'p-2', name: 'Spare' })],
    })
    vi.mocked(getAssignments).mockResolvedValue({ items: [assigned] })
    vi.mocked(putAssignment).mockResolvedValue({ ...assigned, provider_id: 'p-2' })
    renderWithProviders(<AssignmentsSection workspaceId="ws-1" />)

    await userEvent.click(
      (await screen.findAllByRole('button', { name: 'Save' }))[0] as HTMLElement,
    )

    await waitFor(() => expect(putAssignment).toHaveBeenCalled())
    expect(vi.mocked(putAssignment).mock.calls[0]?.[2].provider_id).toBe('p-2')
  })

  it('names the failed test next to the purpose, in words', async () => {
    vi.mocked(getAssignments).mockResolvedValue({ items: [assigned] })
    vi.mocked(putAssignment).mockRejectedValue(
      new ApiError({
        status: 422,
        code: 'ai_test_failed',
        message: 'failed',
        fields: [{ field: 'model', code: 'model_rejected', message: 'failed' }],
      }),
    )
    renderWithProviders(<AssignmentsSection workspaceId="ws-1" />)

    await userEvent.click(
      (await screen.findAllByRole('button', { name: 'Save' }))[0] as HTMLElement,
    )

    await screen.findByText(/The provider does not know this model/)
  })

  it('offers the assistant as a purpose and calls the platform route free only when it is one', async () => {
    const assistant = {
      enabled: true,
      operator_id: 'op-1',
      usable: true,
      model: null,
      allowance: null,
    }
    vi.mocked(apiJson).mockResolvedValue({ ...assistant, source: 'platform' })
    renderWithProviders(<AssignmentsSection workspaceId="ws-1" />)

    await screen.findByText('Assistant')
    await screen.findByText("Platform's model, free daily allowance per person")
  })

  it('does not claim the free allowance for an assistant on its own model', async () => {
    vi.mocked(apiJson).mockResolvedValue({
      enabled: true,
      operator_id: 'op-1',
      usable: true,
      model: 'x',
      allowance: null,
      source: 'workspace',
    })
    renderWithProviders(<AssignmentsSection workspaceId="ws-1" />)

    await screen.findByText('Assistant')
    await waitFor(() => expect(apiJson).toHaveBeenCalled())
    expect(screen.queryByText(/free daily allowance/)).toBeNull()
  })

  it('offers dictation only providers that can transcribe, and says so when there is none', async () => {
    renderWithProviders(<AssignmentsSection workspaceId="ws-1" />)

    await screen.findByText(
      /Your own dictation model needs an OpenAI or OpenAI-compatible provider/,
    )
    expect(screen.getAllByRole('button', { name: 'Save' })).toHaveLength(4)
    expect(screen.queryByPlaceholderText('gpt-4o-mini-transcribe')).toBeNull()
  })

  it('saves dictation with a price per audio minute and no token fields', async () => {
    vi.mocked(getProviders).mockResolvedValue({
      items: [provider({ id: 'p-2', kind: 'openai', name: 'OpenAI' })],
    })
    vi.mocked(putAssignment).mockResolvedValue({ ...assigned, purpose: 'transcribe' })
    renderWithProviders(<AssignmentsSection workspaceId="ws-1" />)

    await userEvent.type(await screen.findByPlaceholderText('gpt-4o-mini-transcribe'), 'whisper-1')
    await userEvent.type(screen.getByLabelText('Price per audio minute, USD'), '0.006')
    const saves = screen.getAllByRole('button', { name: 'Save' })
    await userEvent.click(saves[saves.length - 1] as HTMLElement)

    await waitFor(() =>
      expect(putAssignment).toHaveBeenCalledWith('ws-1', 'transcribe', {
        provider_id: 'p-2',
        model: 'whisper-1',
        usd_per_minute: '0.006',
      }),
    )
  })
})
