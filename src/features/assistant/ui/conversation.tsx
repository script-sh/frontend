'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useRef } from 'react'
import { allows, useCurrentWorkspace, useWorkspaceRole } from '@/features/workspaces'
import { routes } from '@/shared/config/routes'
import { Flash } from '@/shared/ui/flash'
import { IconArrowDown } from '@/shared/ui/icon'
import { Link } from '@/shared/ui/link'
import { Skeleton } from '@/shared/ui/skeleton'
import { Spinner } from '@/shared/ui/spinner'
import { liveSuggestions } from '../model/suggestions'
import { blocksOf } from '../model/timeline'
import { silentPause } from '../model/turns'
import type { Chat } from '../model/use-chat'
import { useComposerOpen } from '../model/use-composer-open'
import { useFollowBottom } from '../model/use-follow-bottom'
import { usePageContext } from '../model/use-page-context'
import { PartView, PauseNotice } from './part-view'
import { StepsTimeline } from './steps-timeline'
import { SuggestionChips } from './suggestion-chips'

function Notice({ chat }: { chat: Chat }): ReactNode {
  const t = useTranslations('assistant.state')
  if (chat.loadState === 'not-found') {
    return (
      <div className="flex flex-col items-start gap-3">
        <Flash tone="warning">{t('notFound')}</Flash>
        <Link href={routes.home()}>{t('newChat')}</Link>
      </div>
    )
  }
  if (chat.loadState === 'forbidden') return <Flash tone="warning">{t('forbidden')}</Flash>
  return <Flash tone="danger">{t('error')}</Flash>
}

export function Conversation({
  chat,
  compact = false,
  playbookMode = false,
}: {
  chat: Chat
  compact?: boolean
  playbookMode?: boolean
}): ReactNode {
  const t = useTranslations('assistant')
  const scroller = useRef<HTMLDivElement>(null)
  const follow = useFollowBottom(scroller, chat.parts?.parts ?? [], chat.sessionId, chat.working)
  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div ref={scroller} onScroll={follow.onScroll} className="min-h-0 flex-1 overflow-y-auto">
        <ConversationBody chat={chat} compact={compact} playbookMode={playbookMode} />
      </div>
      {follow.pinned ? null : (
        <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
          <button
            type="button"
            aria-label={follow.unseen ? t('jump.newBelow') : t('jump.label')}
            onClick={follow.jump}
            className="step-arrive pointer-events-auto relative flex size-9 cursor-pointer items-center justify-center rounded-full border border-border-default bg-control text-fg-default shadow-[var(--shadow-resting-medium)] transition-colors duration-[var(--duration-fast)] ease-[var(--easing)] hover:bg-muted"
          >
            <IconArrowDown />
            {follow.unseen ? (
              <span
                aria-hidden="true"
                className="absolute top-0 right-0 size-2.5 rounded-full border-2 border-[var(--bgColor-default)] bg-accent-emphasis"
              />
            ) : null}
          </button>
        </div>
      )}
    </div>
  )
}

function ConversationBody({
  chat,
  compact,
  playbookMode,
}: {
  chat: Chat
  compact: boolean
  playbookMode: boolean
}): ReactNode {
  const t = useTranslations('assistant')
  const { session, parts } = chat
  const workspaceId = session?.workspace_id ?? ''
  const role = useWorkspaceRole(session?.workspace_id)
  const manager = allows(role, 'manage')

  if (chat.sessionId === null) return <Welcome chat={chat} playbookMode={playbookMode} />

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
  const blocks = blocksOf(parts?.parts ?? [], chat.working)
  const live = liveSuggestions(parts?.parts ?? [])

  return (
    <div className="mx-auto flex w-full max-w-[var(--container-md)] flex-col gap-4 px-6 py-8">
      {blocks.map((block) =>
        block.type === 'part' && block.part.kind === 'suggestions' ? (
          block.part.seq === live?.seq ? (
            <SuggestionChips
              key={block.part.seq}
              items={block.part.items}
              chat={chat}
              workspaceId={workspaceId}
            />
          ) : null
        ) : block.type === 'part' ? (
          <PartView
            key={block.part.seq}
            part={block.part}
            workspaceId={workspaceId}
            manager={manager}
            compact={compact}
          />
        ) : (
          <StepsTimeline
            key={`steps-${block.steps[0]?.seq}`}
            steps={block.steps}
            live={block.live}
            seconds={block.seconds}
          />
        ),
      )}
      {silent === null ? null : (
        <PauseNotice reason={silent} workspaceId={workspaceId} manager={manager} />
      )}
      {chat.working ? (
        <p className="m-0 flex items-center gap-2 text-body-small text-fg-muted" role="status">
          <Spinner />
          {t('composer.working')}
        </p>
      ) : null}
    </div>
  )
}

const STARTERS = ['inventory', 'playbook', 'drift', 'offline'] as const
const PLAYBOOK_STARTERS = ['webServer', 'dockerHost', 'review'] as const

function Welcome({ chat, playbookMode }: { chat: Chat; playbookMode: boolean }): ReactNode {
  const t = useTranslations('assistant.welcome')
  const modes = useTranslations('assistant.modes')
  const workspaceId = useCurrentWorkspace().current?.id ?? ''
  const open = useComposerOpen(chat, workspaceId)
  const pageContext = usePageContext()
  const disabled = !open || chat.working || chat.sending
  const starters = playbookMode
    ? PLAYBOOK_STARTERS.map((starter) => modes(`starters.${starter}`))
    : STARTERS.map((starter) => t(`starters.${starter}`))
  return (
    <div className="mx-auto flex w-full max-w-[var(--container-md)] flex-col gap-2 px-6 py-16">
      <h1 className="m-0 text-title-page">{playbookMode ? modes('heading') : t('title')}</h1>
      <p className="m-0 text-body-medium text-fg-muted">
        {playbookMode ? modes('intro') : t('subtitle')}
      </p>
      <ul aria-label={t('startersLabel')} className="m-0 mt-4 flex list-none flex-wrap gap-2 p-0">
        {starters.map((starter) => (
          <li key={starter}>
            <button
              type="button"
              disabled={disabled}
              onClick={() => void chat.send(starter, pageContext)}
              className="cursor-pointer rounded-full border border-border-default bg-control px-3 py-1.5 text-left text-body-small text-fg-default transition-colors duration-[var(--duration-fast)] ease-[var(--easing)] hover:bg-muted disabled:cursor-not-allowed disabled:text-fg-disabled"
            >
              {starter}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
