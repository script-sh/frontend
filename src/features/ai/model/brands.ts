import type { Brand } from '@/shared/ui/brand-logo'
import type { ProviderKind } from '../api/providers'

const VENDORS: Record<string, Brand> = {
  anthropic: 'claude',
  claude: 'claude',
  openai: 'openai',
  gpt: 'openai',
  google: 'gemini',
  gemini: 'gemini',
  'meta-llama': 'meta',
  meta: 'meta',
  llama: 'meta',
  mistralai: 'mistral',
  mistral: 'mistral',
  deepseek: 'deepseek',
  qwen: 'qwen',
  alibaba: 'qwen',
  'x-ai': 'xai',
  xai: 'xai',
  grok: 'xai',
  cohere: 'cohere',
  perplexity: 'perplexity',
  moonshotai: 'kimi',
  kimi: 'kimi',
  nvidia: 'nvidia',
  microsoft: 'microsoft',
  amazon: 'aws',
  'z-ai': 'zhipu',
  zhipu: 'zhipu',
  minimax: 'minimax',
  bytedance: 'bytedance',
  elevenlabs: 'elevenlabs',
}

const PROVIDERS: Record<ProviderKind, Brand | null> = {
  openrouter: 'openrouter',
  openai: 'openai',
  anthropic: 'anthropic',
  openai_compatible: 'generic',
}

export function providerBrand(kind: ProviderKind | null): Brand | null {
  return kind === null ? null : PROVIDERS[kind]
}

export function vendorOf(model: string): string | null {
  const slash = model.indexOf('/')
  if (slash > 0) return model.slice(0, slash).toLowerCase()
  const head = model.toLowerCase().split(/[-_.:]/)[0]
  return head === undefined || head === '' ? null : head
}

export function modelBrand(model: string | null, kind: ProviderKind | null): Brand | null {
  if (model !== null) {
    const vendor = vendorOf(model)
    if (vendor !== null && vendor in VENDORS) return VENDORS[vendor] ?? null
  }
  if (kind === 'anthropic') return 'claude'
  if (kind === 'openrouter' || kind === 'openai_compatible') return null
  return providerBrand(kind)
}

const UPPER = new Set(['gpt', 'ai', 'llm', 'vl', 'r1', 'v2', 'v3', 'o1', 'o3', 'o4', 'tts'])

export function prettyModel(model: string): string {
  const tail = model.slice(model.lastIndexOf('/') + 1)
  return tail
    .split(/[-_]/)
    .filter((word) => word !== '')
    .map((word) => {
      const lower = word.toLowerCase()
      if (UPPER.has(lower)) return lower.toUpperCase()
      if (/^\d/.test(word)) return word
      return word.charAt(0).toUpperCase() + word.slice(1)
    })
    .join(' ')
}
