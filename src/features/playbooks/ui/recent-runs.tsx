'use client'

import { useQuery } from '@tanstack/react-query'
import { useLocale, useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { routes } from '@/shared/config/routes'
import { formatAbsolute, formatRelative } from '@/shared/lib/format/date'
import { Badge } from '@/shared/ui/badge'
import { Link } from '@/shared/ui/link'
import { Panel, PanelHeader } from '@/shared/ui/panel'
import type { RunResponse } from '../api/types'
import { runsQueryOptions } from '../model/queries'

export function RecentRuns({ playbookId }: { playbookId: string }): ReactNode {
  const t = useTranslations('playbooks.delivery.runs')
  const query = useQuery(runsQueryOptions(playbookId))

  if (query.data === undefined) return null
  const runs = query.data.items

  return (
    <Panel as="section" className="overflow-hidden">
      <PanelHeader title={t('title')} description={t('subtitle')} />
      {runs.length === 0 ? (
        <p className="m-0 px-5 py-4 text-body-small text-fg-muted">{t('empty')}</p>
      ) : (
        <ul className="m-0 flex list-none flex-col p-0">
          {runs.map((run) => (
            <RunRow key={run.id} playbookId={playbookId} run={run} />
          ))}
        </ul>
      )}
    </Panel>
  )
}

function RunRow({ playbookId, run }: { playbookId: string; run: RunResponse }): ReactNode {
  const t = useTranslations('playbooks.delivery.runs')
  const locale = useLocale()
  const details = [
    run.os,
    t('seconds', { seconds: run.seconds }),
    run.client_ip === null ? null : t('from', { address: run.client_ip }),
  ].filter((part): part is string => part !== null)

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-1 border-border-muted border-t px-5 py-3 first:border-t-0">
      <Badge tone={run.status === 'ok' ? 'success' : 'attention'}>
        {run.status === 'ok'
          ? t('ok', { total: run.total })
          : t('failed', { step: run.step, total: run.total, code: run.exit_code })}
      </Badge>
      <Link href={routes.playbookVersion(playbookId, run.version_id)} className="text-body-small">
        {t('version', { number: run.version_number })}
      </Link>
      <span className="text-body-small text-fg-muted">{details.join(' · ')}</span>
      <time
        dateTime={run.reported_at}
        title={formatAbsolute(run.reported_at, locale)}
        className="ml-auto text-body-small text-fg-subtle"
      >
        {formatRelative(run.reported_at, locale)}
      </time>
    </li>
  )
}
