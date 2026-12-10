import { describe, expect, it } from 'vitest'
import type { AssistantState, ChatModelChoice } from '../api/assistant'
import { chatChoiceOf, type HeldChoice, parseStoredChoice, restoreChoice } from './chat-choice'

function entry(change: Partial<ChatModelChoice>): ChatModelChoice {
  return {
    id: 'platform-entry',
    source: 'platform',
    provider_id: null,
    provider_name: null,
    provider_kind: null,
    model: null,
    name: null,
    label: null,
    is_default: false,
    efforts: [],
    context_window: null,
    input_usd_per_mtok: null,
    output_usd_per_mtok: null,
    price_known: true,
    usable: true,
    unavailable_reason: null,
    ...change,
  }
}

const platform = entry({ is_default: true })
const sonnet = entry({
  id: 'sonnet-entry',
  source: 'workspace',
  provider_id: 'p1',
  model: 'claude-sonnet',
  efforts: ['low', 'medium', 'high'],
})

function status(models: ChatModelChoice[], change: Partial<AssistantState> = {}): AssistantState {
  return {
    enabled: true,
    operator_id: 'o',
    usable: true,
    source: 'workspace',
    model: null,
    allowance: null,
    modes: ['ask', 'playbook', 'normal'],
    models,
    default_model: models.find((item) => item.is_default)?.id ?? null,
    ...change,
  }
}

const sonnetRef = { provider_id: 'p1', id: 'claude-sonnet' }
const held = (change: Partial<HeldChoice>): HeldChoice => ({
  mode: 'normal',
  targets: null,
  model: null,
  effort: null,
  ...change,
})

describe('restoreChoice', () => {
  it('keeps an effort only while the model it ends up on offers it', () => {
    const chosen = held({ model: sonnetRef, effort: 'high' })
    expect(restoreChoice(chosen, status([platform, sonnet]))).toEqual(chosen)

    const unusable = { ...sonnet, usable: false, unavailable_reason: 'price' as const }
    expect(restoreChoice(chosen, status([platform, unusable]))).toEqual(held({}))

    expect(restoreChoice(chosen, status([platform]))).toEqual(held({}))
  })

  it('names no model when the choice is the default, so the turn follows the default', () => {
    const asDefault = { ...sonnet, is_default: true }
    const restored = restoreChoice(
      held({ model: sonnetRef, effort: 'low' }),
      status([{ ...platform, is_default: false }, asDefault]),
    )
    expect(restored).toEqual(held({ effort: 'low' }))
    expect(chatChoiceOf(restored)).toEqual({ mode: 'normal', effort: 'low' })
  })

  it('does not match a platform choice to a provider entry or a model of another provider', () => {
    const other = { ...sonnet, id: 'other', provider_id: 'p2', is_default: false }
    const restored = restoreChoice(
      held({ model: { provider_id: 'p3', id: 'claude-sonnet' }, effort: 'high' }),
      status([platform, other]),
    )
    expect(restored.model).toBeNull()
    expect(restored.effort).toBeNull()
  })

  it('drops targets with a mode the status no longer offers', () => {
    const restored = restoreChoice(
      held({ mode: 'playbook', targets: ['alpine'] }),
      status([platform], { modes: ['ask', 'normal'] }),
    )
    expect(restored).toEqual(held({}))
  })
})

describe('parseStoredChoice', () => {
  it('reads a damaged field as unset and a damaged document as nothing', () => {
    expect(
      parseStoredChoice(
        JSON.stringify({ mode: 'auto', targets: 'x', model: { id: 1 }, effort: 'max' }),
      ),
    ).toEqual(held({}))
    expect(parseStoredChoice('{')).toBeNull()
    expect(parseStoredChoice(null)).toBeNull()
  })
})
