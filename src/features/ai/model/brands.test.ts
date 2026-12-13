import { describe, expect, it } from 'vitest'
import { modelBrand, prettyModel } from './brands'

describe('modelBrand', () => {
  it('shows the vendor of an OpenRouter model, not OpenRouter', () => {
    expect(modelBrand('anthropic/claude-sonnet-5.5', 'openrouter')).toBe('claude')
    expect(modelBrand('x-ai/grok-4', 'openrouter')).toBe('xai')
  })

  it('falls back to a monogram for an unknown vendor behind a router, never the router logo', () => {
    expect(modelBrand('aionlabs/aion-3.0', 'openrouter')).toBeNull()
    expect(modelBrand('my-own-model', 'openai_compatible')).toBeNull()
  })

  it('uses the provider for a direct key', () => {
    expect(modelBrand('whatever', 'anthropic')).toBe('claude')
    expect(modelBrand('whatever', 'openai')).toBe('openai')
  })
})

describe('prettyModel', () => {
  it('drops the vendor prefix and keeps version numbers', () => {
    expect(prettyModel('anthropic/claude-haiku-5.5')).toBe('Claude Haiku 5.5')
    expect(prettyModel('openai/gpt-6-mini')).toBe('GPT 6 Mini')
  })
})
