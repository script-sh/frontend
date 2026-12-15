'use client'

import { useLocale, useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import type { CalendarDay } from '../api/changes'
import { CALENDAR_WEEKS, calendarCells, intensity } from '../model/days'

const CELL = 12
const GAP = 3
const STEP = CELL + GAP

export function ChangeCalendar({ days }: { days: readonly CalendarDay[] }): ReactNode {
  const t = useTranslations('changes.calendar')
  const locale = useLocale()
  const cells = calendarCells(days, new Date())
  const label = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' })
  return (
    <figure className="m-0 flex flex-col gap-2">
      <svg
        role="img"
        aria-label={t('label')}
        viewBox={`0 0 ${CALENDAR_WEEKS * STEP} ${7 * STEP}`}
        className="w-full"
      >
        {cells.map((cell) => {
          const unmanaged = cell.unmanaged > 0
          const count = cell.managed + cell.unmanaged
          return (
            <rect
              key={cell.day}
              x={cell.column * STEP}
              y={cell.row * STEP}
              width={CELL}
              height={CELL}
              rx={2}
              className={
                count === 0
                  ? 'fill-neutral-muted'
                  : unmanaged
                    ? 'fill-[var(--fgColor-attention)]'
                    : 'fill-[var(--fgColor-success)]'
              }
              opacity={count === 0 ? 1 : intensity(count)}
            >
              <title>
                {t('cell', {
                  day: label.format(new Date(`${cell.day}T00:00:00Z`)),
                  managed: cell.managed,
                  unmanaged: cell.unmanaged,
                })}
              </title>
            </rect>
          )
        })}
      </svg>
      <figcaption className="flex gap-4 text-body-small text-fg-muted">
        <span className="flex items-center gap-1.5">
          <span aria-hidden="true" className="size-3 rounded-sm bg-[var(--fgColor-success)]" />
          {t('managed')}
        </span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden="true" className="size-3 rounded-sm bg-[var(--fgColor-attention)]" />
          {t('unmanaged')}
        </span>
      </figcaption>
    </figure>
  )
}
