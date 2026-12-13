import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/shared/lib/http/api-error'
import { renderWithProviders } from '@/shared/lib/test/render-with-providers'
import {
  type CatalogModel,
  type ChatModel,
  getCatalog,
  getChatModels,
  postChatModel,
} from '../api/chat-models'
import { getProviders, type Provider } from '../api/providers'
import { ChatModelsSection } from './chat-models-section'

vi.mock('../api/chat-models', async (original) => ({
  ...(await original<typeof import('../api/chat-models')>()),
  getChatModels: vi.fn(),
  getCatalog: vi.fn(),
  postChatModel: vi.fn(),
  postCatalogRefresh: vi.fn(),
}))
vi.mock('../api/providers', async (original) => ({
  ...(await original<typeof import('../api/providers')>()),
  getProviders: vi.fn(),
}))

function provider(id: string, kind: Provider['kind'], name: string): Provider {
  return {
    id,
    kind,
    funding: 'byok',
    name,
    base_url: null,
    key_hint: 'wxyz',
    status: 'ok',
    last_error: null,
    last_error_at: null,
    last_used_at: null,
    last_tested_at: null,
    disabled: false,
    created_by: null,
    created_at: '2026-12-01T00:00:00Z',
  }
}

function listed(model: string, change: Partial<CatalogModel> = {}): CatalogModel {
  return {
    model,
    name: null,
    context_window: 200000,
    max_output_tokens: null,
    input_usd_per_mtok: '3',
    output_usd_per_mtok: '15',
    price_source: 'provider',
    tool_calling: true,
    effort: false,
    forced_tools: null,
    image_input: null,
    missing: false,
    last_seen_at: '2026-12-01T00:00:00Z',
    ...change,
  }
}

const platform: ChatModel = {
  id: 'platform-entry',
  source: 'platform',
  provider_id: null,
  provider_name: null,
  provider_kind: null,
  model: null,
  name: null,
  label: null,
  is_default: true,
  efforts: [],
  context_window: null,
  input_usd_per_mtok: null,
  output_usd_per_mtok: null,
  price_known: true,
  usable: true,
  unavailable_reason: null,
  max_output_tokens: 4096,
  price_source: null,
  override: false,
  tool_calling: true,
  forced_tools: true,
  missing: false,
  created_at: '2026-12-01T00:00:00Z',
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(getChatModels).mockResolvedValue({ items: [platform] })
  vi.mocked(getProviders).mockResolvedValue({
    items: [provider('p1', 'openrouter', 'Router'), provider('p2', 'anthropic', 'Claude')],
  })
  vi.mocked(getCatalog).mockImplementation(async (_workspace, providerId) => ({
    provider_id: providerId,
    refreshed_at: '2026-12-01T00:00:00Z',
    outcome: 'ok',
    complete: true,
    models:
      providerId === 'p1'
        ? [listed('router/alpha'), listed('router/plain', { tool_calling: false })]
        : [listed('claude-gamma')],
  }))
})

describe('chat models section', () => {
  it('adds picks from two providers, keeps a refused one selected with its reason', async () => {
    const user = userEvent.setup()
    vi.mocked(postChatModel).mockImplementation(async (_workspace, body) => {
      if (body.model === 'router/alpha') {
        throw new ApiError({ status: 409, code: 'ai_chat_model_limit', message: '' })
      }
      return { ...platform, id: 'new', source: 'workspace', is_default: false }
    })
    renderWithProviders(<ChatModelsSection workspaceId="ws-1" />)

    await user.click(await screen.findByRole('button', { name: 'Add models' }))
    expect(await screen.findByRole('checkbox', { name: 'Select router/plain' })).toBeDisabled()
    await user.click(screen.getByRole('checkbox', { name: 'Select router/alpha' }))
    await user.click(screen.getByRole('button', { name: 'Claude' }))
    await user.click(await screen.findByRole('checkbox', { name: 'Select claude-gamma' }))
    await user.click(screen.getByRole('button', { name: 'Add 2 models' }))

    await waitFor(() => expect(postChatModel).toHaveBeenCalledTimes(2))
    expect(postChatModel).toHaveBeenCalledWith('ws-1', {
      provider_id: 'p2',
      model: 'claude-gamma',
    })
    expect(await screen.findByRole('button', { name: 'Add 1 model' })).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Router' }))
    expect(await screen.findByText('At most 30 models can be allowed.')).toBeVisible()
    expect(screen.getByRole('checkbox', { name: 'Select router/alpha' })).toBeChecked()
  })

  it('keeps the reason of an allowed model that cannot answer and offers no removal of the default', async () => {
    vi.mocked(getChatModels).mockResolvedValue({
      items: [
        platform,
        {
          ...platform,
          id: 'gpt',
          source: 'workspace',
          provider_id: 'p3',
          provider_name: 'OpenAI',
          model: 'gpt-x',
          is_default: false,
          usable: false,
          unavailable_reason: 'price',
          price_known: false,
        },
      ],
    })
    renderWithProviders(<ChatModelsSection workspaceId="ws-1" />)

    expect(
      await screen.findByText('No price, and this workspace has a budget: enter prices.'),
    ).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Remove script.sh model' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Remove gpt-x' })).toBeVisible()
  })
})
