'use client'

import { useLocale, useTranslations } from 'next-intl'
import { type KeyboardEvent, type ReactNode, useState } from 'react'
import { routes } from '@/shared/config/routes'
import { cn } from '@/shared/lib/cn'
import { formatRelative } from '@/shared/lib/format/date'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { ConfirmDialog } from '@/shared/ui/confirm-dialog'
import { Flash } from '@/shared/ui/flash'
import { IconKebab, IconPlus } from '@/shared/ui/icon'
import { Input } from '@/shared/ui/input'
import { Link } from '@/shared/ui/link'
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@/shared/ui/menu'
import { Skeleton } from '@/shared/ui/skeleton'
import type { Session } from '../api/assistant'
import { useDeleteSession, useRenameSession, useSessionList } from '../model/use-sessions'

const MAX_TITLE = 200

function RenameRow({
  session,
  workspaceId,
  onDone,
}: {
  session: Session
  workspaceId: string
  onDone: () => void
}): ReactNode {
  const t = useTranslations('assistant.list')
  const rename = useRenameSession(workspaceId)
  const [title, setTitle] = useState(session.title)
  const trimmed = title.trim()
  const valid = trimmed.length >= 1 && trimmed.length <= MAX_TITLE

  const save = () => {
    if (!valid) return
    rename.mutate({ id: session.id, title: trimmed }, { onSuccess: onDone, onError: onDone })
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      save()
    } else if (event.key === 'Escape') {
      event.preventDefault()
      onDone()
    }
  }

  return (
    <div className="flex items-center gap-1 px-1 py-1">
      <Input
        size="medium"
        aria-label={t('renameLabel')}
        value={title}
        maxLength={MAX_TITLE}
        autoFocus
        onChange={(event) => setTitle(event.target.value)}
        onKeyDown={onKeyDown}
      />
      <Button
        size="small"
        variant="primary"
        disabled={!valid}
        loading={rename.isPending}
        onClick={save}
      >
        {t('save')}
      </Button>
    </div>
  )
}

function Row({
  session,
  active,
  workspaceId,
}: {
  session: Session
  active: boolean
  workspaceId: string
}): ReactNode {
  const t = useTranslations('assistant.list')
  const locale = useLocale()
  const remove = useDeleteSession(workspaceId, active ? session.id : null)
  const [renaming, setRenaming] = useState(false)
  const [confirming, setConfirming] = useState(false)

  if (renaming) {
    return (
      <li>
        <RenameRow session={session} workspaceId={workspaceId} onDone={() => setRenaming(false)} />
      </li>
    )
  }

  return (
    <li
      className={cn(
        'group flex items-center gap-1 rounded-medium pr-1 transition-colors duration-[var(--duration-fast)]',
        active ? 'bg-selected' : 'hover:bg-hover',
      )}
    >
      <Link
        href={routes.assistantChat(session.id)}
        variant="plain"
        aria-current={active ? 'page' : undefined}
        className="flex min-w-0 flex-1 flex-col gap-0.5 px-2.5 py-2"
      >
        <span className="truncate text-body-medium text-fg-default">{session.title}</span>
        <span className="flex items-center gap-2 text-body-small text-fg-subtle">
          {formatRelative(session.last_activity_at, locale)}
          {session.state === 'paused' ? <Badge tone="attention">{t('paused')}</Badge> : null}
          {session.state === 'ended' ? <span>{t('ended')}</span> : null}
        </span>
      </Link>
      <Menu>
        <MenuTrigger
          aria-label={t('menu')}
          className="rounded-medium p-1.5 text-fg-muted outline-none hover:bg-hover hover:text-fg-default focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus-outlineColor)]"
        >
          <IconKebab />
        </MenuTrigger>
        <MenuContent align="end">
          <MenuItem onSelect={() => setRenaming(true)}>{t('rename')}</MenuItem>
          <MenuItem onSelect={() => setConfirming(true)}>{t('delete')}</MenuItem>
        </MenuContent>
      </Menu>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={t('deleteTitle')}
        description={t('deleteBody')}
        confirmLabel={t('deleteConfirm')}
        cancelLabel={t('cancel')}
        busy={remove.isPending}
        error={remove.isError && remove.error.status !== 404 ? t('deleteFailed') : undefined}
        onConfirm={() =>
          remove.mutate(session.id, {
            onSuccess: () => setConfirming(false),
            onError: (error) => {
              if (error.status === 404) setConfirming(false)
            },
          })
        }
      />
    </li>
  )
}

export function ChatList({
  workspaceId,
  activeId,
}: {
  workspaceId: string | null
  activeId: string | null
}): ReactNode {
  const t = useTranslations('assistant.list')
  const query = useSessionList(workspaceId)
  const sessions = query.data?.pages.flatMap((page) => page.items)

  return (
    <nav aria-label={t('label')} className="flex h-full min-h-0 flex-col gap-3">
      <Link href={routes.home()} variant="plain" tabIndex={-1}>
        <Button fullWidth leadingIcon={<IconPlus />}>
          {t('newChat')}
        </Button>
      </Link>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {workspaceId === null || query.isPending ? (
          <Skeleton height={120} radius="medium" />
        ) : query.isError ? (
          <Flash tone="danger">{t('loadFailed')}</Flash>
        ) : sessions === undefined || sessions.length === 0 ? (
          <div className="flex flex-col gap-1 px-2.5">
            <p className="m-0 text-body-small text-fg-default">{t('empty')}</p>
            <p className="m-0 text-body-small text-fg-muted">{t('emptyHint')}</p>
          </div>
        ) : (
          <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
            {sessions.map((session) => (
              <Row
                key={session.id}
                session={session}
                active={session.id === activeId}
                workspaceId={workspaceId}
              />
            ))}
          </ul>
        )}
        {query.hasNextPage ? (
          <div className="pt-2">
            <Button
              size="small"
              fullWidth
              loading={query.isFetchingNextPage}
              onClick={() => void query.fetchNextPage()}
            >
              {t('loadMore')}
            </Button>
          </div>
        ) : null}
      </div>
    </nav>
  )
}
