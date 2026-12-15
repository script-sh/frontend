'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'
import { ATTRIBUTIONS, type Attribution } from '../api/changes'

export function AttributionFilter({
  value,
  onChange,
}: {
  value: Attribution | null
  onChange: (next: Attribution | null) => void
}): ReactNode {
  const t = useTranslations('changes')
  const options: (Attribution | null)[] = [null, ...ATTRIBUTIONS]
  return (
    <fieldset aria-label={t('filterLabel')} className="m-0 flex flex-wrap gap-2 border-0 p-0">
      {options.map((option) => (
        <button
          key={option ?? 'all'}
          type="button"
          aria-pressed={value === option}
          onClick={() => onChange(option)}
          className={cn(
            'rounded-full border px-3 py-1 text-body-small',
            value === option
              ? 'border-accent-emphasis bg-accent-muted text-fg-default'
              : 'border-border-default text-fg-muted',
          )}
        >
          {option === null ? t('all') : t(`attribution.${option}`)}
        </button>
      ))}
    </fieldset>
  )
}
