'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type ReactNode, useEffect, useState } from 'react'
import { type PlaybookViewMode, routes } from '@/shared/config/routes'
import { notFound } from '@/shared/i18n/navigation'
import { translateKey } from '@/shared/i18n/translate-key'
import { Button } from '@/shared/ui/button'
import { Flash } from '@/shared/ui/flash'
import {
  IconCopy,
  IconDownload,
  IconFileCode,
  IconFork,
  IconKebab,
  IconLayers,
} from '@/shared/ui/icon'
import { Link } from '@/shared/ui/link'
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@/shared/ui/menu'
import { Skeleton } from '@/shared/ui/skeleton'
import { exportFileName, exportPlaybook } from '../model/playbook-export'
import { playbookQueryOptions } from '../model/queries'
import { saveJson } from '../model/save-json'
import { readStoredDrafts, type StoredDrafts } from '../model/stored-drafts'
import { DraftPendingBanner } from './draft-pending-banner'
import { ForkPanel } from './fork-panel'
import { ForkedFrom } from './forked-from'
import { OverviewBoard } from './overview-board'
import { PlaybookScript } from './playbook-script'

const COLUMN = 'flex max-w-[var(--container-md)] flex-col gap-4'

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

  const currentVersionNumber = query.data?.current_version.version_number ?? null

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

  const actions = (
    <>
      <Link
        href={
          script ? routes.playbook(playbookId) : routes.playbook(playbookId, { view: 'script' })
        }
        variant="plain"
        tabIndex={-1}
      >
        <Button size="small" leadingIcon={script ? <IconLayers /> : <IconFileCode />}>
          {t(script ? 'view.showSteps' : 'view.showScript')}
        </Button>
      </Link>
      <Menu>
        <MenuTrigger asChild>
          <Button size="small" variant="invisible" aria-label={t('view.more')}>
            <IconKebab />
          </Button>
        </MenuTrigger>
        <MenuContent align="start">
          <MenuItem
            onSelect={() => saveJson(exportFileName(playbook.title), exportPlaybook(playbook))}
          >
            <IconDownload />
            {share('export')}
          </MenuItem>
          <MenuItem onSelect={() => setForking(true)}>
            <IconFork />
            {t('fork.open')}
          </MenuItem>
          <MenuItem asChild>
            <Link href={routes.newPlaybook({ from: playbookId })} variant="plain">
              <IconCopy />
              {share('duplicate')}
            </Link>
          </MenuItem>
        </MenuContent>
      </Menu>
    </>
  )

  return (
    <div className="flex flex-col gap-4">
      {drafts === null || drafts.cell === 'L1' ? null : (
        <DraftPendingBanner
          playbookId={playbookId}
          drafts={drafts}
          currentVersionNumber={version.version_number}
        />
      )}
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
        <>
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
          <PlaybookScript playbookId={playbookId} />
        </>
      ) : (
        <OverviewBoard playbook={playbook} toolbar={actions} />
      )}
    </div>
  )
}
