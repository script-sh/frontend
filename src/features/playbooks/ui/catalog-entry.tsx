'use client'

import { useLocale, useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { useSession } from '@/features/session'
import { routes } from '@/shared/config/routes'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { formatRelative } from '@/shared/lib/format/date'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Flash } from '@/shared/ui/flash'
import { IconArrowRight, IconFork } from '@/shared/ui/icon'
import { Link } from '@/shared/ui/link'
import { Panel, PanelHeader } from '@/shared/ui/panel'
import { Skeleton } from '@/shared/ui/skeleton'
import type { CatalogDetail } from '../api/catalog'
import type { SeverityValue } from '../api/types'
import { useCatalogEntry } from '../model/use-catalog'
import { VERDICT_TONES } from './analysis-panel'
import { ForkPanel } from './fork-panel'
import { OsMark } from './os-mark'
import { RunCommand } from './pull-panel'
import { ReadOnlyStep } from './read-only-step'

function isSeverity(value: string): value is SeverityValue {
  return value in VERDICT_TONES
}

function Header({ entry }: { entry: CatalogDetail }): ReactNode {
  const t = useTranslations('playbooks')
  const locale = useLocale()
  return (
    <header className="flex flex-col gap-3">
      <Link href={routes.explore()} variant="muted" className="w-fit text-body-small">
        {t('catalog.back')}
      </Link>
      <div className="flex flex-wrap items-center gap-3">
        <OsMark targets={entry.targets} />
        <h1 className="m-0 text-title-page">{entry.title}</h1>
      </div>
      <p className="m-0 flex flex-wrap items-center gap-x-2 text-body-medium text-fg-muted">
        {entry.author.kind === 'user' ? (
          <Link href={routes.explore({ author: entry.author.name })} variant="accent">
            {entry.author.name}
          </Link>
        ) : (
          <span className="text-fg-default">{entry.author.name}</span>
        )}
        <span>·</span>
        <span>{t('versions.version', { number: entry.version_number })}</span>
        <span>·</span>
        <span>{t('catalog.published', { time: formatRelative(entry.published_at, locale) })}</span>
        <span>·</span>
        <span>{t('catalog.pulls', { count: entry.pulls_30d })}</span>
        <span>·</span>
        <span className="inline-flex items-center gap-1">
          <IconFork />
          {t('catalog.forks', { count: entry.forks })}
        </span>
      </p>
      {entry.tags.length === 0 ? null : (
        <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
          {entry.tags.map((tag) => (
            <li key={tag}>
              <Link
                href={routes.explore({ tag })}
                variant="plain"
                className="inline-flex rounded-full border border-border-default px-2.5 py-0.5 font-mono text-body-small text-fg-muted hover:text-fg-default"
              >
                {tag}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </header>
  )
}

function Review({ entry }: { entry: CatalogDetail }): ReactNode {
  const t = useTranslations('playbooks')
  const review = entry.review
  return (
    <Flash tone="info">
      <div className="flex flex-col gap-2">
        <span>{t('catalog.notVetted')}</span>
        {review === null ? null : (
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-weight-medium">{t('catalog.review')}</span>
            {isSeverity(review.verdict) ? (
              <Badge tone={VERDICT_TONES[review.verdict]}>
                {t(`analysis.verdict.${review.verdict}`)}
              </Badge>
            ) : null}
            {review.risk_score === null ? null : (
              <span className="text-fg-muted">
                {t('analysis.score', { score: review.risk_score })}
              </span>
            )}
            {review.summary === null ? null : <span>{review.summary}</span>}
          </span>
        )}
      </div>
    </Flash>
  )
}

function Fork({ entry }: { entry: CatalogDetail }): ReactNode {
  const t = useTranslations('playbooks.catalog')
  const session = useSession()
  const [open, setOpen] = useState(false)

  if (session.status === 'unknown') return null
  if (session.status === 'anonymous') {
    return (
      <Link
        href={routes.login({ next: routes.exploreEntry(entry.playbook_id) })}
        variant="plain"
        tabIndex={-1}
      >
        <Button leadingIcon={<IconFork />}>{t('signInToFork')}</Button>
      </Link>
    )
  }
  if (!open) {
    return (
      <Button leadingIcon={<IconFork />} onClick={() => setOpen(true)}>
        {t('fork')}
      </Button>
    )
  }
  return (
    <ForkPanel
      source={{ versionId: entry.version_id, title: entry.title }}
      onCancel={() => setOpen(false)}
    />
  )
}

export function CatalogEntry({ id }: { id: string }): ReactNode {
  const t = useTranslations('playbooks')
  const root = useTranslations()
  const entry = useCatalogEntry(id)

  if (entry.error !== null) {
    const error = ApiError.is(entry.error) ? entry.error : normalizeThrown(entry.error)
    return (
      <div className="flex flex-col items-start gap-3">
        <Flash tone={error.status === 404 ? 'info' : 'danger'}>
          {error.status === 404
            ? t('catalog.gone')
            : translateKey(root, errorCopyKey(error, 'generic'))}
        </Flash>
        <Link href={routes.explore()} variant="accent" className="inline-flex items-center gap-1">
          {t('catalog.back')}
          <IconArrowRight />
        </Link>
      </div>
    )
  }
  if (entry.data === undefined) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton height={96} radius="medium" />
        <Skeleton height={160} radius="medium" />
      </div>
    )
  }

  const data = entry.data
  return (
    <div className="flex flex-col gap-6">
      <Header entry={data} />
      <Review entry={data} />
      <Panel as="section">
        <PanelHeader title={t('catalog.run')} />
        <div className="flex flex-col gap-4 p-5">
          <RunCommand
            target={{ kind: 'pinned', versionId: data.version_id }}
            access={{ visibility: 'public', latestLinkEnabled: false }}
            checkable={false}
            targets={data.targets}
            requiredVariables={data.required_variables}
            modules={data.steps.map((step) => step.payload.module)}
          />
          <div>
            <Fork entry={data} />
          </div>
        </div>
      </Panel>
      <section className="flex flex-col gap-3">
        <h2 className="m-0 text-title-small">{t('list.steps', { count: data.steps.length })}</h2>
        <ol className="m-0 flex list-none flex-col gap-3 p-0">
          {data.steps.map((step) => (
            <ReadOnlyStep
              key={step.hash_id + String(step.index)}
              step={step}
              disclosure="expanded"
            />
          ))}
        </ol>
      </section>
    </div>
  )
}
