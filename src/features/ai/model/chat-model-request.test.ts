import { describe, expect, it } from 'vitest'
import type { CatalogModel } from '../api/chat-models'
import { chatModelRequest, type ModelPick } from './chat-model-request'

function listed(change: Partial<CatalogModel> = {}): CatalogModel {
  return {
    model: 'gpt-x',
    name: null,
    context_window: null,
    max_output_tokens: null,
    input_usd_per_mtok: null,
    output_usd_per_mtok: null,
    price_source: null,
    tool_calling: true,
    effort: false,
    forced_tools: null,
    image_input: null,
    missing: false,
    last_seen_at: '',
    ...change,
  }
}

function pick(change: Partial<ModelPick>): ModelPick {
  return {
    providerId: 'p1',
    providerKind: 'openai',
    entry: listed(),
    testTools: false,
    askEffort: false,
    input: '',
    output: '',
    ...change,
  }
}

describe('chatModelRequest', () => {
  it('holds back an unpriced model until both prices are typed, except on OpenRouter', () => {
    expect(chatModelRequest(pick({}))).toBeNull()
    expect(chatModelRequest(pick({ input: '1' }))).toBeNull()
    expect(chatModelRequest(pick({ input: '1', output: '2' }))).toEqual({
      provider_id: 'p1',
      model: 'gpt-x',
      input_usd_per_mtok: '1',
      output_usd_per_mtok: '2',
    })
    expect(chatModelRequest(pick({ providerKind: 'openrouter' }))).toEqual({
      provider_id: 'p1',
      model: 'gpt-x',
    })
  })

  it('asks for the paid tool test only when tool calling is unknown, and never for a model without tools', () => {
    const unknown = listed({
      tool_calling: null,
      input_usd_per_mtok: '1',
      output_usd_per_mtok: '2',
    })
    expect(chatModelRequest(pick({ entry: unknown }))).toBeNull()
    expect(chatModelRequest(pick({ entry: unknown, testTools: true }))?.tool_calling).toBe(true)
    expect(
      chatModelRequest(
        pick({ entry: listed({ tool_calling: false }), providerKind: 'openrouter' }),
      ),
    ).toBeNull()
  })

  it('sends effort only when the catalogue does not say and the admin asked for it', () => {
    const priced = { input_usd_per_mtok: '1', output_usd_per_mtok: '2' }
    expect(
      chatModelRequest(pick({ entry: listed({ ...priced, effort: null }), askEffort: true }))
        ?.effort,
    ).toBe(true)
    expect(
      chatModelRequest(pick({ entry: listed({ ...priced, effort: true }), askEffort: true })),
    ).not.toHaveProperty('effort')
  })
})
