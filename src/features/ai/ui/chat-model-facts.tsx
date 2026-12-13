'use client'

import { useLocale, useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { usd } from '../model/money'

export function ChatModelFacts({
  contextWindow,
  input,
  output,
  priced,
  extra = [],
}: {
  contextWindow: number | null
  input: string | null
  output: string | null
  priced: boolean
  extra?: readonly string[]
}): ReactNode {
  const t = useTranslations('ai.chatModels')
  const locale = useLocale()
  const tokens =
    contextWindow === null
      ? null
      : new Intl.NumberFormat(locale, { notation: 'compact' }).format(contextWindow)
  const prices =
    input !== null && output !== null
      ? t('prices', { input: usd(input), output: usd(output) })
      : priced
        ? null
        : t('noPrice')
  const facts = [tokens === null ? null : t('context', { tokens }), prices, ...extra].filter(
    (fact) => fact !== null,
  )
  if (facts.length === 0) return null
  return <span className="text-body-small text-fg-muted">{facts.join(' · ')}</span>
}
