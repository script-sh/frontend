import { describe, expect, it } from 'vitest'
import { providerRequest, testModel } from './provider-request'

describe('providerRequest', () => {
  it('sends no base URL for a provider with a fixed endpoint, whatever the hidden field holds', () => {
    expect(providerRequest('openrouter', ' Team ', ' sk-or-1 ', 'https://evil.example')).toEqual({
      kind: 'openrouter',
      name: 'Team',
      api_key: 'sk-or-1',
    })
  })

  it('refuses a key with inner whitespace rather than storing a pasted line break', () => {
    expect(providerRequest('openai', 'A', 'sk-a\nsk-b', '')).toBeNull()
  })

  it('refuses a compatible provider without an https base URL', () => {
    expect(providerRequest('openai_compatible', 'Local', 'k', 'http://llm.example.com')).toBeNull()
    expect(providerRequest('openai_compatible', 'Local', 'k', '')).toBeNull()
    expect(
      providerRequest('openai_compatible', 'Local', 'k', ' https://llm.example.com/v1 '),
    ).toEqual({
      kind: 'openai_compatible',
      name: 'Local',
      api_key: 'k',
      base_url: 'https://llm.example.com/v1',
    })
  })

  it('tests no blank model', () => {
    expect(testModel('   ')).toBeNull()
    expect(testModel(' openai/gpt-4o-mini ')).toBe('openai/gpt-4o-mini')
  })
})
