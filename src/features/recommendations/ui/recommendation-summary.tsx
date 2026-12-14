'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { translateKey } from '@/shared/i18n/translate-key'
import { Tag } from '@/shared/ui/tag'
import { formatSize } from '../model/selection'
import { useRecommendationSummary } from '../model/use-recommendations'

export function RecommendationSummaryStrip({
  workspaceId,
}: {
  workspaceId: string | null
}): ReactNode {
  const t = useTranslations('recommendations')
  const root = useTranslations()
  const query = useRecommendationSummary(workspaceId)
  const rules = query.data?.rules ?? []
  if (query.data === undefined || rules.length === 0) return null
  return (
    <section
      aria-label={t('stripLabel')}
      className="flex flex-wrap items-center gap-2 rounded-large border border-border-default bg-default p-3"
    >
      <span className="text-body-small text-fg-muted">
        {t('stripLead', { size: formatSize(query.data.saves_mb) })}
      </span>
      {rules.map((total) => (
        <Tag key={total.rule}>
          {translateKey(root, `recommendations.rules.${total.rule}`)}: {total.findings} ·{' '}
          {t('onMachines', { count: total.machines })}
        </Tag>
      ))}
    </section>
  )
}
