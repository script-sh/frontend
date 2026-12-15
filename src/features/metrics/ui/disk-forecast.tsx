'use client'

import { useLocale, useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Meter } from '@/shared/ui/chart/meter'
import { daysLabel, forecastTone } from '../model/forecast'
import { useForecast } from '../model/use-metrics'

export function DiskForecast({ machineId }: { machineId: string }): ReactNode {
  const t = useTranslations('metrics.forecast')
  const locale = useLocale()
  const query = useForecast(machineId)
  const disks = query.data?.disks ?? []
  if (disks.length === 0) return null
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' })
  return (
    <section
      aria-label={t('title')}
      className="flex flex-col gap-3 rounded-large border border-border-default bg-default p-4"
    >
      <h2 className="m-0 text-title-small">{t('title')}</h2>
      <ul className="m-0 flex list-none flex-col gap-4 p-0">
        {disks.map((item) => {
          const left = item.days_until_full === null ? null : daysLabel(item.days_until_full)
          return (
            <li key={item.mount} className="flex flex-col gap-1">
              <Meter
                label={item.mount}
                value={item.used_percent ?? 0}
                tone={forecastTone(item)}
                valueLabel={item.used_percent === null ? '–' : `${Math.round(item.used_percent)}%`}
              />
              <span className="text-body-small text-fg-muted">
                {item.outlook === 'filling' && left !== null && item.full_at !== null
                  ? left.unit === 'today'
                    ? t('fullToday')
                    : t('filling', {
                        count: left.count,
                        date: date.format(new Date(item.full_at)),
                        rate: Math.round((item.slope_per_day ?? 0) * 10) / 10,
                      })
                  : t(item.outlook)}
              </span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
