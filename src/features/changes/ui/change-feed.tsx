'use client'

import { useLocale, useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { translateKey } from '@/shared/i18n/translate-key'
import { Button } from '@/shared/ui/button'
import { Tag } from '@/shared/ui/tag'
import type { Change } from '../api/changes'
import { groupByDay } from '../model/days'

function shownValue(side: Record<string, unknown> | null): string {
  if (side === null) return ''
  const first = Object.values(side)[0]
  return typeof first === 'string' || typeof first === 'number' ? String(first) : ''
}

function Delta({ change }: { change: Change }): ReactNode {
  if (change.kind === 'bulk') {
    const after = change.after as { count?: number } | null
    return <span className="text-fg-muted">{after?.count ?? 0}</span>
  }
  const before = shownValue(change.before)
  const after = shownValue(change.after)
  if (before === '' && after === '') return null
  return (
    <span className="font-mono text-body-small text-fg-muted">
      {before !== '' ? before : '—'} → {after !== '' ? after : '—'}
    </span>
  )
}

function Who({ change }: { change: Change }): ReactNode {
  const t = useTranslations('changes.attribution')
  if (change.attribution === 'unmanaged') return <Tag>{t('unmanaged')}</Tag>
  return (
    <Tag>
      {t(change.attribution)}
      {change.approved_by !== null ? ` · ${t('approved')}` : ''}
    </Tag>
  )
}

export function ChangeFeed({
  items,
  hasMore,
  loadingMore,
  onMore,
  machineName,
}: {
  items: readonly Change[]
  hasMore: boolean
  loadingMore: boolean
  onMore: () => void
  machineName?: (id: string) => string | undefined
}): ReactNode {
  const t = useTranslations('changes')
  const root = useTranslations()
  const locale = useLocale()
  const dayFormat = new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeZone: 'UTC' })
  const timeFormat = new Intl.DateTimeFormat(locale, { timeStyle: 'short' })
  if (items.length === 0) return <p className="m-0 text-body-medium text-fg-muted">{t('none')}</p>
  return (
    <div className="flex flex-col gap-6">
      {groupByDay(items).map((group) => (
        <section key={group.day} className="flex flex-col gap-2">
          <h3 className="m-0 text-title-small">
            {dayFormat.format(new Date(`${group.day}T00:00:00Z`))}
          </h3>
          <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
            {group.items.map((change) => (
              <li
                key={change.id}
                className="flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-medium border border-border-muted px-3 py-2"
              >
                <span className="text-body-small text-fg-muted">
                  {translateKey(root, `changes.kinds.${change.kind}`)}
                </span>
                <span className="text-body-medium text-weight-semibold">{change.subject}</span>
                <Delta change={change} />
                {machineName?.(change.machine_id) !== undefined ? (
                  <span className="text-body-small text-fg-muted">
                    {machineName(change.machine_id)}
                  </span>
                ) : null}
                <span className="ml-auto flex items-center gap-2">
                  <Who change={change} />
                  <time className="text-body-small text-fg-subtle" dateTime={change.at}>
                    {timeFormat.format(new Date(change.at))}
                  </time>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {hasMore ? (
        <div>
          <Button onClick={onMore} disabled={loadingMore}>
            {t('more')}
          </Button>
        </div>
      ) : null}
    </div>
  )
}
