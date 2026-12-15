'use client'

import { useLocale, useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { type AvailabilityBand, bandOf, worstDay } from '../model/availability'
import { useAvailability } from '../model/use-metrics'

const CELL = 14
const GAP = 3

const FILL: Record<AvailabilityBand, string> = {
  up: 'var(--fgColor-success)',
  degraded: 'var(--fgColor-attention)',
  down: 'var(--fgColor-danger)',
  unknown: 'var(--bgColor-muted)',
}

export function AvailabilityStrip({ machineId }: { machineId: string }): ReactNode {
  const t = useTranslations('metrics.availability')
  const locale = useLocale()
  const query = useAvailability(machineId)
  if (query.data === undefined) return null
  const { days, overall_percent: overall } = query.data
  const label = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' })
  const worst = worstDay(days)
  return (
    <section
      aria-label={t('title')}
      className="flex flex-col gap-2 rounded-large border border-border-default bg-default p-4"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="m-0 text-title-small">{t('title')}</h2>
        <span className="text-body-small text-fg-muted">
          {overall === null ? t('noData') : t('overall', { percent: overall })}
        </span>
      </div>
      <svg
        role="img"
        aria-label={t('title')}
        viewBox={`0 0 ${days.length * (CELL + GAP) - GAP} ${CELL}`}
        className="w-full"
      >
        {days.map((item, index) => (
          <rect
            key={item.day}
            x={index * (CELL + GAP)}
            y={0}
            width={CELL}
            height={CELL}
            rx={3}
            style={{ fill: FILL[bandOf(item.up_percent)] }}
          >
            <title>
              {label.format(new Date(`${item.day}T00:00:00Z`))}:{' '}
              {item.up_percent === null ? t('unknownDay') : `${item.up_percent}%`}
            </title>
          </rect>
        ))}
      </svg>
      <div className="flex justify-between text-body-small text-fg-muted">
        <span>{t('days', { count: days.length })}</span>
        {worst === null || (worst.up_percent ?? 100) >= 99 ? null : (
          <span>
            {t('worst', {
              day: label.format(new Date(`${worst.day}T00:00:00Z`)),
              percent: worst.up_percent ?? 0,
            })}
          </span>
        )}
      </div>
    </section>
  )
}
