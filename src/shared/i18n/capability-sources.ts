'use client'

import { useTranslations } from 'next-intl'
import { translateKey } from './translate-key'

export function useCapabilitySources(): (names: readonly string[]) => string {
  const t = useTranslations('common.capabilitySources')
  return (names) => {
    const labels = names.map((name) =>
      t.has(name as Parameters<typeof t.has>[0]) ? translateKey(t, name) : name,
    )
    return [...new Set(labels)].join(', ')
  }
}
