'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { type PlaybookViewMode, routes } from '@/shared/config/routes'
import { notFound } from '@/shared/i18n/navigation'
import { translateKey } from '@/shared/i18n/translate-key'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import { Flash } from '@/shared/ui/flash'
import { IconCopy, IconDownload, IconFileCode, IconFork, IconLayers } from '@/shared/ui/icon'
import { Link } from '@/shared/ui/link'
import { Skeleton } from '@/shared/ui/skeleton'
import { useArrivals } from '../model/arrivals'
import { exportFileName, exportPlaybook } from '../model/playbook-export'
import { playbookQueryOptions } from '../model/queries'
import { saveJson } from '../model/save-json'
import { readStoredDrafts, type StoredDrafts } from '../model/stored-drafts'
import { useExplanation } from '../model/use-explanation'
import { AnalysisPanel } from './analysis-panel'
import { DraftPendingBanner } from './draft-pending-banner'
import { ExplainPanel } from './explain-panel'
import { ForkPanel } from './fork-panel'
import { ForkedFrom } from './forked-from'
import { PlaybookAbout } from './playbook-about'
import { IndicatorsOnceUsed } from './playbook-indicators'
import { PlaybookScript } from './playbook-script'
import { ReadOnlyStep } from './read-only-step'

const COLUMN = 'flex max-w-[var(--container-md)] flex-col gap-4'
const RAIL = 'grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_var(--rail-width)]'

export function PlaybookViewSkeleton(): ReactNode {
  return (
    <div className={COLUMN}>
      <div className="flex flex-col gap-3">
        <Skeleton height={32} radius="medium" />
        <Skeleton height={44} radius="medium" />
        <Skeleton height={44} radius="medium" />
        <Skeleton height={44} radius="medium" />
      </div>
    </div>
  )
}

export function PlaybookView({
  playbookId,
  view = 'steps',
}: {
  playbookId: string
  view?: PlaybookViewMode
}): ReactNode {
  const t = useTranslations('playbooks')
  const share = useTranslations('playbooks.share')
  const root = useTranslations()
  const query = useQuery(playbookQueryOptions(playbookId))
  const [drafts, setDrafts] = useState<StoredDrafts | null>(null)
  const [forking, setForking] = useState(false)

  const steps = query.data?.current_version.steps ?? []
  const landing = useArrivals(
    query.data?.current_version.id,
    steps.map((step) => step.hash_id),
  )
  const list = useRef<HTMLOListElement>(null)
  const currentVersionNumber = query.data?.current_version.version_number ?? null

  useEffect(() => {
    if (landing.arrived.size === 0) return
    list.current
      ?.querySelector('[data-landed="true"]')
      ?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [landing.arrived])
  const explanation = useExplanation(query.data?.current_version.id ?? '', query.data?.workspace_id)

  useEffect(() => {
    if (currentVersionNumber === null) return
    setDrafts(readStoredDrafts(playbookId, currentVersionNumber))
  }, [playbookId, currentVersionNumber])

  if (query.data === undefined) {
    const loadError = query.error
    if (loadError === null) return <PlaybookViewSkeleton />
    if (loadError.status === 404) notFound()
    return (
      <Flash tone="danger">
        <div className="flex flex-col items-start gap-3">
          <span>
            {translateKey(
              root,
              loadError.status === 403 ? 'playbooks.errors.notYours' : 'errors.unknown',
            )}
          </span>
          <div className="flex gap-2">
            {loadError.status === 403 ? null : (
              <Button onClick={() => void query.refetch()}>{root('errors.tryAgain')}</Button>
            )}
            <Link href={routes.home()}>{root('errors.goHome')}</Link>
          </div>
        </div>
      </Flash>
    )
  }

  const playbook = query.data
  const version = playbook.current_version

  const script = view === 'script'

  return (
    <div className="flex flex-col gap-6">
      <IndicatorsOnceUsed playbookId={playbookId} />
      <div className={RAIL}>
        <div className="flex min-w-0 flex-col gap-4">
          {drafts === null || drafts.cell === 'L1' ? null : (
            <DraftPendingBanner
              playbookId={playbookId}
              drafts={drafts}
              currentVersionNumber={version.version_number}
            />
          )}
          <header className="flex flex-wrap items-center gap-3">
            <h2 className="m-0 text-title-small">
              {t('list.steps', { count: version.steps.length })}
              <span
                className={cn(
                  'ml-2 text-body-medium text-fg-subtle text-weight-medium',
                  landing.bumped && 'version-bump',
                )}
              >
                {t('versions.version', { number: version.version_number })}
              </span>
            </h2>
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <Link
                href={
                  script
                    ? routes.playbook(playbookId)
                    : routes.playbook(playbookId, { view: 'script' })
                }
                variant="plain"
                tabIndex={-1}
              >
                <Button size="small" leadingIcon={script ? <IconLayers /> : <IconFileCode />}>
                  {t(script ? 'view.showSteps' : 'view.showScript')}
                </Button>
              </Link>
              <Button
                size="small"
                leadingIcon={<IconDownload />}
                onClick={() => saveJson(exportFileName(playbook.title), exportPlaybook(playbook))}
              >
                {share('export')}
              </Button>
              <Button size="small" leadingIcon={<IconFork />} onClick={() => setForking(true)}>
                {t('fork.open')}
              </Button>
              <Link href={routes.newPlaybook({ from: playbookId })} variant="plain" tabIndex={-1}>
                <Button size="small" leadingIcon={<IconCopy />}>
                  {share('duplicate')}
                </Button>
              </Link>
            </div>
          </header>
          {forking ? (
            <ForkPanel
              source={{ versionId: version.id, title: playbook.title }}
              onCancel={() => setForking(false)}
            />
          ) : null}
          {playbook.forked_from_version_id ? (
            <ForkedFrom versionId={playbook.forked_from_version_id} />
          ) : null}
          {script ? (
            <PlaybookScript playbookId={playbookId} />
          ) : (
            <>
              <div data-spotlight="explain">
                <ExplainPanel explanation={explanation} />
              </div>
              <ol
                ref={list}
                data-spotlight="steps"
                className="m-0 flex list-none flex-col gap-2 p-0"
              >
                {version.steps.map((step, position) => (
                  <ReadOnlyStep
                    key={step.hash_id + String(step.index)}
                    step={step}
                    disclosure="collapsible"
                    explanation={explanation.stepText.get(step.index)}
                    landed={landing.arrived.has(position)}
                  />
                ))}
              </ol>
              <div data-spotlight="safety_review">
                <AnalysisPanel versionId={version.id} />
              </div>
            </>
          )}
        </div>
        <PlaybookAbout playbook={playbook} />
      </div>
    </div>
  )
}
