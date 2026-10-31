'use client'

import { useLocale, useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { routes } from '@/shared/config/routes'
import { formatAbsolute, formatRelative } from '@/shared/lib/format/date'
import { Link } from '@/shared/ui/link'
import { Panel, PanelHeader } from '@/shared/ui/panel'
import type { PlaybookResponse } from '../api/types'
import { TagList } from './tag-list'
import { useTargetsLabel } from './use-targets-label'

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
  const labelTargets = useTargetsLabel()
  const locale = useLocale()
  const version = playbook.current_version
  const lastPulled = playbook.pulls.last_pulled_at

  return (
    <Panel as="div" className="overflow-hidden md:sticky md:top-8 md:self-start">
      <PanelHeader title={t('about.title')} />
      <dl className="m-0 py-2">
        <AboutRow
          label={t('about.osTarget')}
          value={t('list.osDefault', { os: labelTargets(playbook.default_targets) })}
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
        <AboutRow
          label={t('delivery.pulls.label')}
          value={
            <span title={t('delivery.pulls.hint')}>
              {t('delivery.pulls.count', { count: playbook.pulls.count })}
            </span>
          }
        />
        <AboutRow
          label={t('delivery.pulls.last')}
          value={
            lastPulled === null ? (
              <span className="text-fg-subtle">{t('delivery.pulls.never')}</span>
            ) : (
              <time dateTime={lastPulled} title={formatAbsolute(lastPulled, locale)}>
                {formatRelative(lastPulled, locale)}
              </time>
            )
          }
        />
      </dl>
      <div className="flex flex-col gap-2 border-border-muted border-t px-5 py-4">
        <span className="text-body-medium text-fg-muted">{t('tags.label')}</span>
        {playbook.tags.length === 0 ? (
          <Link href={routes.playbookSettings(playbook.id)} className="text-body-small">
            {t('settings.tags.add')}
          </Link>
        ) : (
          <TagList tags={playbook.tags} />
        )}
      </div>
    </Panel>
  )
}
