'use client'

import { useLocale, useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { routes } from '@/shared/config/routes'
import { formatAbsolute, formatRelative } from '@/shared/lib/format/date'
import { Flash } from '@/shared/ui/flash'
import { Link } from '@/shared/ui/link'
import type { StoredDrafts } from '../model/stored-drafts'

export type DraftPendingBannerProps = {
  playbookId: string
  drafts: StoredDrafts
  currentVersionNumber: number
}

const STALE_CELLS: ReadonlySet<StoredDrafts['cell']> = new Set(['L5', 'L6'])
const SET_ASIDE_ALSO_CELLS: ReadonlySet<StoredDrafts['cell']> = new Set(['L4', 'L6'])

export function DraftPendingBanner({
  playbookId,
  drafts,
  currentVersionNumber,
}: DraftPendingBannerProps): ReactNode {
  const t = useTranslations('playbooks.draft.pending')
  const locale = useLocale()

  if (drafts.cell === 'L1') return null

  const { active, deferred, cell } = drafts
  const saved = active === null ? null : new Date(active.savedAt)
  const savedAt = saved === null || Number.isNaN(saved.getTime()) ? null : saved.toISOString()

  const activeLine =
    active === null || savedAt === null ? null : STALE_CELLS.has(cell) ? (
      <p key="active" className="m-0">
        {t('activeStale', {
          base: active.baseVersionNumber ?? 0,
          current: currentVersionNumber,
        })}
      </p>
    ) : (
      <p key="active" className="m-0" title={formatAbsolute(savedAt, locale)}>
        {t('active', { time: formatRelative(savedAt, locale) })}
      </p>
    )

  const setAsideLine =
    deferred === null ? null : SET_ASIDE_ALSO_CELLS.has(cell) ? (
      <p key="setAside" className="m-0">
        {t('setAsideAlso', { base: deferred.baseVersionNumber ?? 0 })}
      </p>
    ) : (
      <p key="setAside" className="m-0">
        {t('setAsideOnly', { base: deferred.baseVersionNumber ?? 0 })}
      </p>
    )

  return (
    <Flash tone={STALE_CELLS.has(cell) ? 'warning' : 'info'}>
      <div className="flex flex-col items-start gap-2">
        {activeLine}
        {setAsideLine}
        <Link href={routes.playbookEdit(playbookId)}>{t('continue')}</Link>
      </div>
    </Flash>
  )
}
