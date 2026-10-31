'use client'

import { useLocale, useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { routes } from '@/shared/config/routes'
import { cn } from '@/shared/lib/cn'
import { formatAbsolute, formatRelative } from '@/shared/lib/format/date'
import { Badge } from '@/shared/ui/badge'
import { IconArrowRight, IconCompare } from '@/shared/ui/icon'
import { Link } from '@/shared/ui/link'
import { PanelRow } from '@/shared/ui/panel'
import type { VersionSummaryResponse } from '../api/types'
import { useTargetsLabel } from './use-targets-label'

export type VersionRowProps = {
  playbookId: string
  version: VersionSummaryResponse
  current: boolean
  previousId: string | null
}

export function VersionRow({
  playbookId,
  version,
  current,
  previousId,
}: VersionRowProps): ReactNode {
  const t = useTranslations('playbooks.versions')
  const labelTargets = useTargetsLabel()
  const delivery = useTranslations('playbooks.delivery')
  const locale = useLocale()

  return (
    <PanelRow className="border-border-muted border-b transition-colors duration-[var(--duration-fast)] last:border-b-0 hover:bg-hover">
      <div className="flex min-w-0 items-center gap-4">
        <span
          aria-hidden="true"
          className={cn(
            'inline-flex size-10 shrink-0 items-center justify-center rounded-full border font-mono text-body-small text-weight-semibold',
            current
              ? 'border-[var(--borderColor-accent-muted)] bg-accent-muted text-fg-accent'
              : 'border-border-default bg-muted text-fg-muted',
          )}
        >
          v{version.version_number}
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-title-small">
              {t('version', { number: version.version_number })}
            </span>
            {current ? <Badge tone="accent">{t('current')}</Badge> : null}
            {version.pullable ? null : <Badge tone="attention">{t('notServable')}</Badge>}
          </div>
          <span className="text-body-small text-fg-muted">
            {t('steps', { count: version.step_count })}
            {' · '}
            {labelTargets(version.targets)}
            {' · '}
            <time dateTime={version.created_at} title={formatAbsolute(version.created_at, locale)}>
              {t('created', { time: formatRelative(version.created_at, locale) })}
            </time>
            {' · '}
            <span title={delivery('pulls.hint')}>
              {delivery('pulls.count', { count: version.pulls.count })}
            </span>
          </span>
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap items-center justify-end gap-x-4 gap-y-1">
        {previousId === null ? null : (
          <Link
            href={routes.playbookCompare(playbookId, { base: previousId, head: version.id })}
            className="inline-flex items-center gap-1 text-body-small text-fg-muted"
          >
            <IconCompare />
            {t('compare.action')}
          </Link>
        )}
        <Link
          href={routes.playbookVersion(playbookId, version.id)}
          className="inline-flex items-center gap-1 text-body-medium text-weight-medium"
        >
          {t('open')}
          <IconArrowRight />
        </Link>
      </div>
    </PanelRow>
  )
}
