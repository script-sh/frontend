'use client'

import { useQuery } from '@tanstack/react-query'
import { useLocale, useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { useWorkspaceScope } from '@/features/workspaces'
import { routes } from '@/shared/config/routes'
import { formatAbsolute, formatRelative } from '@/shared/lib/format/date'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { Link } from '@/shared/ui/link'
import { getOverview } from '../api/overview'

function Tile({ label, value }: { label: string; value: ReactNode }): ReactNode {
  return (
    <div className="flex flex-col gap-1 rounded-large border border-border-default bg-default px-4 py-3 shadow-[var(--shadow-resting-small)]">
      <span className="text-body-small text-fg-muted">{label}</span>
      <span className="text-title-medium tabular-nums">{value}</span>
    </div>
  )
}

export function AccountOverview(): ReactNode {
  const t = useTranslations('playbooks.overview')
  const locale = useLocale()
  const scope = useWorkspaceScope()
  const query = useQuery({
    queryKey: queryKeys.overview(scope),
    queryFn: () => getOverview(scope),
  })
  const data = query.data

  if (data === undefined || data.playbooks === 0) return null
  const last = data.pulls.last_pulled_at

  return (
    <section className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Tile label={t('playbooks')} value={data.playbooks} />
        <Tile label={t('fetches')} value={data.pulls.count} />
        <Tile
          label={t('lastFetch')}
          value={
            last === null ? (
              <span className="text-fg-subtle">{t('never')}</span>
            ) : (
              <time dateTime={last} title={formatAbsolute(last, locale)}>
                {formatRelative(last, locale)}
              </time>
            )
          }
        />
        <Tile label={t('private')} value={data.private} />
      </div>
      {data.most_pulled.length === 0 ? null : (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-body-small text-fg-muted">
          <span className="text-weight-medium text-fg-default">{t('mostFetched')}</span>
          {data.most_pulled.map((row) => (
            <Link key={row.id} href={routes.playbook(row.id)} className="text-body-small">
              {row.title} · {t('fetchCount', { count: row.count })}
            </Link>
          ))}
        </div>
      )}
    </section>
  )
}
