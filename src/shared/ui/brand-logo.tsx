import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'
import { BrandMark } from './brand-mark'
import { IconServer } from './icon'

const BRANDS = {
  anthropic: { file: 'anthropic', mono: true },
  aws: { file: 'aws-color', mono: false },
  bytedance: { file: 'bytedance-color', mono: false },
  claude: { file: 'claude-color', mono: false },
  claudeCode: { file: 'claudecode-color', mono: false },
  cohere: { file: 'cohere-color', mono: false },
  cursor: { file: 'cursor', mono: true },
  deepseek: { file: 'deepseek-color', mono: false },
  elevenlabs: { file: 'elevenlabs', mono: true },
  gemini: { file: 'gemini-color', mono: false },
  kimi: { file: 'kimi-color', mono: false },
  mcp: { file: 'mcp', mono: true },
  meta: { file: 'meta-color', mono: false },
  microsoft: { file: 'microsoft-color', mono: false },
  minimax: { file: 'minimax-color', mono: false },
  mistral: { file: 'mistral-color', mono: false },
  nvidia: { file: 'nvidia-color', mono: false },
  openai: { file: 'openai', mono: true },
  openrouter: { file: 'openrouter', mono: true },
  perplexity: { file: 'perplexity-color', mono: false },
  qwen: { file: 'qwen-color', mono: false },
  xai: { file: 'xai', mono: true },
  zhipu: { file: 'zhipu-color', mono: false },
} as const

export type Brand = keyof typeof BRANDS | 'scriptsh' | 'generic'

const TILE: Record<'small' | 'medium' | 'large', { box: string; glyph: number }> = {
  small: { box: 'size-6 rounded-small', glyph: 14 },
  medium: { box: 'size-8 rounded-medium', glyph: 18 },
  large: { box: 'size-11 rounded-large', glyph: 26 },
}

export function BrandLogo({
  brand,
  fallback,
  size = 'medium',
  className,
}: {
  brand: Brand | null
  fallback: string
  size?: 'small' | 'medium' | 'large'
  className?: string
}): ReactNode {
  const tile = TILE[size]
  const box = cn(
    'inline-grid shrink-0 place-items-center border border-border-muted bg-muted',
    tile.box,
    className,
  )
  if (brand === 'scriptsh') {
    return (
      <span aria-hidden="true" className={cn('inline-grid shrink-0 place-items-center', className)}>
        <BrandMark size={size === 'small' ? 24 : size === 'medium' ? 32 : 44} />
      </span>
    )
  }
  if (brand === 'generic') {
    return (
      <span aria-hidden="true" className={cn(box, 'text-fg-muted')}>
        <IconServer size={size === 'large' ? 24 : 16} />
      </span>
    )
  }
  if (brand === null) {
    const letter = Array.from(fallback.trim())[0]?.toUpperCase() ?? '·'
    return (
      <span aria-hidden="true" className={cn(box, 'text-body-small text-weight-semibold')}>
        {letter}
      </span>
    )
  }
  const { file, mono } = BRANDS[brand]
  const url = `/brands/${file}.svg`
  return (
    <span aria-hidden="true" className={box}>
      {mono ? (
        <span
          className="bg-fg-default"
          style={{
            width: tile.glyph,
            height: tile.glyph,
            maskImage: `url(${url})`,
            maskSize: 'contain',
            maskRepeat: 'no-repeat',
            maskPosition: 'center',
          }}
        />
      ) : (
        <span
          style={{
            width: tile.glyph,
            height: tile.glyph,
            backgroundImage: `url(${url})`,
            backgroundSize: 'contain',
            backgroundRepeat: 'no-repeat',
            backgroundPosition: 'center',
          }}
        />
      )}
    </span>
  )
}
