'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useEffect, useRef } from 'react'
import { allows, useWorkspaceRole } from '@/features/workspaces'
import { routes } from '@/shared/config/routes'
import { Flash } from '@/shared/ui/flash'
import { Link } from '@/shared/ui/link'
import { Skeleton } from '@/shared/ui/skeleton'
import { Spinner } from '@/shared/ui/spinner'
import { silentPause } from '../model/turns'
import type { Chat } from '../model/use-chat'
import { PartView, PauseNotice } from './part-view'

function Notice({ chat }: { chat: Chat }): ReactNode {
  const t = useTranslations('assistant.state')
  if (chat.loadState === 'not-found') {
    return (
      <div className="flex flex-col items-start gap-3">
        <Flash tone="warning">{t('notFound')}</Flash>
        <Link href={routes.assistant()}>{t('newChat')}</Link>
      </div>
    )
  }
  if (chat.loadState === 'forbidden') return <Flash tone="warning">{t('forbidden')}</Flash>
  return <Flash tone="danger">{t('error')}</Flash>
}

export function Conversation({ chat }: { chat: Chat }): ReactNode {
  const t = useTranslations('assistant')
  const { session, parts } = chat
  const workspaceId = session?.workspace_id ?? ''
  const role = useWorkspaceRole(session?.workspace_id)
  const manager = allows(role, 'manage')
  const endRef = useRef<HTMLDivElement>(null)
  const count = parts?.parts.length ?? 0

  useEffect(() => {
    if (count > 0) endRef.current?.scrollIntoView?.({ block: 'end' })
  }, [count])

  if (chat.sessionId === null) return <Welcome />

  if (
    chat.loadState === 'not-found' ||
    chat.loadState === 'forbidden' ||
    chat.loadState === 'error'
  ) {
    return (
      <div className="mx-auto w-full max-w-[var(--container-md)] px-6 py-8">
        <Notice chat={chat} />
      </div>
    )
  }

  if (chat.loadState === 'loading') {
    return (
      <div className="mx-auto flex w-full max-w-[var(--container-md)] flex-col gap-4 px-6 py-8">
        <Skeleton height={48} radius="medium" />
        <Skeleton height={96} radius="medium" />
      </div>
    )
  }

  const silent = session !== undefined && parts !== undefined ? silentPause(parts, session) : null

  return (
    <div className="mx-auto flex w-full max-w-[var(--container-md)] flex-col gap-4 px-6 py-8">
      {(parts?.parts ?? []).map((part) => (
        <PartView key={part.seq} part={part} workspaceId={workspaceId} manager={manager} />
      ))}
      {silent === null ? null : (
        <PauseNotice reason={silent} workspaceId={workspaceId} manager={manager} />
      )}
      {chat.working ? (
        <p className="m-0 flex items-center gap-2 text-body-small text-fg-muted" role="status">
          <Spinner />
          {t('composer.working')}
        </p>
      ) : null}
      <div ref={endRef} />
    </div>
  )
}

function Welcome(): ReactNode {
  const t = useTranslations('assistant.welcome')
  return (
    <div className="mx-auto flex w-full max-w-[var(--container-md)] flex-col gap-2 px-6 py-16">
      <h1 className="m-0 text-title-page">{t('title')}</h1>
      <p className="m-0 text-body-medium text-fg-muted">{t('subtitle')}</p>
    </div>
  )
}
