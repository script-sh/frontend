'use client'

import { useLocale, useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { routes } from '@/shared/config/routes'
import { cn } from '@/shared/lib/cn'
import { formatAbsolute, formatRelative } from '@/shared/lib/format/date'
import { IconArrowRight, IconLock } from '@/shared/ui/icon'
import { Link } from '@/shared/ui/link'
import type { PlaybookSummaryResponse } from '../api/types'
import { OsMark } from './os-mark'
import { TagList } from './tag-list'

type Readiness = 'ready' | 'unchecked' | 'revoked'

function readinessOf(playbook: PlaybookSummaryResponse): Readiness {
  if (playbook.current_version.revoked_at !== null) return 'revoked'
  return playbook.current_version.pullable ? 'ready' : 'unchecked'
}

const READINESS_DOT: Record<Readiness, string> = {
  ready: 'var(--fgColor-success)',
  unchecked: 'var(--fgColor-attention)',
  revoked: 'var(--fgColor-danger)',
}

export function PlaybookCard({ playbook }: { playbook: PlaybookSummaryResponse }): ReactNode {
  const t = useTranslations('playbooks')
  const locale = useLocale()
  const version = playbook.current_version
  const readiness = readinessOf(playbook)

  return (
    <Link
      href={routes.playbook(playbook.id)}
      variant="plain"
      className={cn(
        'group relative flex w-full flex-col gap-4 overflow-hidden rounded-large border border-border-default bg-default p-5',
        'shadow-[var(--shadow-resting-medium)] transition-[border-color,transform,box-shadow] duration-[var(--duration-medium)] ease-[var(--easing)]',
        'hover:-translate-y-0.5 hover:border-border-neutral-emphasis hover:shadow-[var(--shadow-floating-small)]',
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <OsMark targets={playbook.default_targets} />
        {playbook.visibility === 'private' ? (
          <span className="inline-flex items-center gap-1 text-body-small text-fg-subtle">
            <IconLock />
            {t('settings.access.private')}
          </span>
        ) : null}
      </div>

      <div className="flex min-w-0 flex-col gap-1">
        <h3 className="m-0 truncate text-title-small text-fg-default">{playbook.title}</h3>
        <p className="m-0 text-body-small text-fg-muted">
          {t('versions.version', { number: version.version_number })}
          {' · '}
          {t('list.steps', { count: version.step_count })}
          {' · '}
          {t('delivery.pulls.count', { count: playbook.pulls.count })}
        </p>
      </div>

      {playbook.tags.length === 0 ? null : (
        <TagList tags={playbook.tags} limit={3} linked={false} />
      )}

      <div className="mt-auto flex items-center justify-between gap-3 border-border-muted border-t pt-4">
        <span className="inline-flex items-center gap-2 text-body-small text-fg-muted">
          <span
            aria-hidden="true"
            className="size-1.5 rounded-full"
            style={{
              backgroundColor: READINESS_DOT[readiness],
              boxShadow: `0 0 0 3px color-mix(in oklab, ${READINESS_DOT[readiness]} 20%, transparent)`,
            }}
          />
          {t(`delivery.status.${readiness}`)}
        </span>
        <span className="inline-flex items-center gap-1.5 text-body-small text-fg-subtle">
          <time dateTime={playbook.updated_at} title={formatAbsolute(playbook.updated_at, locale)}>
            {formatRelative(playbook.updated_at, locale)}
          </time>
          <span className="inline-flex -translate-x-1 opacity-0 transition-[opacity,transform] duration-[var(--duration-medium)] group-hover:translate-x-0 group-hover:opacity-100">
            <IconArrowRight />
          </span>
        </span>
      </div>
    </Link>
  )
}
