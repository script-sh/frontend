'use client'

import { useLocale, useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { routes } from '@/shared/config/routes'
import { formatAbsolute, formatRelative } from '@/shared/lib/format/date'
import { Link } from '@/shared/ui/link'
import { PanelRow } from '@/shared/ui/panel'
import type { PlaybookSummaryResponse } from '../api/types'
import { osTargetLabel } from '../model/os-target'

export function PlaybookRow({ playbook }: { playbook: PlaybookSummaryResponse }): ReactNode {
  const t = useTranslations('playbooks')
  const locale = useLocale()
  const version = playbook.current_version

  return (
    <PanelRow align="start" className="border-border-muted border-b last:border-b-0">
      <Link href={routes.playbook(playbook.id)} variant="plain" className="block min-w-0 flex-1">
        <span className="block text-title-small text-fg-accent">{playbook.title}</span>
        <span className="mt-1 block text-body-small text-fg-muted">
          {t('versions.version', { number: version.version_number })}
          {' · '}
          {t('list.steps', { count: version.step_count })}
          {' · '}
          {t('list.osDefault', { os: osTargetLabel(playbook.default_os_target) })}
          {' · '}
          <time dateTime={playbook.updated_at} title={formatAbsolute(playbook.updated_at, locale)}>
            {t('list.updated', { time: formatRelative(playbook.updated_at, locale) })}
          </time>
        </span>
      </Link>
    </PanelRow>
  )
}
