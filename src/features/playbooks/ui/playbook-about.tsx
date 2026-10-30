'use client'

import { useLocale, useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { formatAbsolute, formatRelative } from '@/shared/lib/format/date'
import { Panel, PanelHeader } from '@/shared/ui/panel'
import type { PlaybookResponse } from '../api/types'
import { osTargetLabel } from '../model/os-target'

function AboutRow({ label, value }: { label: string; value: ReactNode }): ReactNode {
  return (
    <div className="flex justify-between gap-4 px-5 py-2.5">
      <dt className="text-body-medium text-fg-muted">{label}</dt>
      <dd className="m-0 text-right text-body-medium text-fg-default">{value}</dd>
    </div>
  )
}

export function PlaybookAbout({ playbook }: { playbook: PlaybookResponse }): ReactNode {
  const t = useTranslations('playbooks')
  const locale = useLocale()
  const version = playbook.current_version

  return (
    <Panel as="div" className="overflow-hidden md:sticky md:top-8 md:self-start">
      <PanelHeader title={t('about.title')} />
      <dl className="m-0 py-2">
        <AboutRow
          label={t('about.osTarget')}
          value={t('list.osDefault', { os: osTargetLabel(playbook.default_os_target) })}
        />
        <AboutRow
          label={t('about.currentVersion')}
          value={t('versions.version', { number: version.version_number })}
        />
        <AboutRow
          label={t('about.steps')}
          value={t('list.steps', { count: version.steps.length })}
        />
        <AboutRow
          label={t('about.created')}
          value={
            <time
              dateTime={playbook.created_at}
              title={formatAbsolute(playbook.created_at, locale)}
            >
              {formatRelative(playbook.created_at, locale)}
            </time>
          }
        />
        <AboutRow
          label={t('about.updated')}
          value={
            <time
              dateTime={playbook.updated_at}
              title={formatAbsolute(playbook.updated_at, locale)}
            >
              {formatRelative(playbook.updated_at, locale)}
            </time>
          }
        />
      </dl>
    </Panel>
  )
}
