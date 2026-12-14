'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Segmented } from '@/shared/ui/segmented'
import { METRIC_RANGES, type MetricsRange } from '../model/range'

export function RangeSwitch({
  value,
  onChange,
}: {
  value: MetricsRange
  onChange(next: MetricsRange): void
}): ReactNode {
  const t = useTranslations('metrics.range')
  return (
    <Segmented
      label={t('label')}
      value={value}
      options={METRIC_RANGES.map((range) => ({ value: range, label: t(range) }))}
      onChange={onChange}
    />
  )
}
