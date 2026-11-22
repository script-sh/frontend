'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'
import { IconCheck, IconChevronDown, IconPlus } from '@/shared/ui/icon'
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuLabel,
  MenuSeparator,
  MenuTrigger,
} from '@/shared/ui/menu'
import { useSessionList } from '../model/use-sessions'

export function ChatPicker({
  workspaceId,
  currentId,
  onPick,
  className,
}: {
  workspaceId: string
  currentId: string | null
  onPick: (sessionId: string | null) => void
  className?: string
}): ReactNode {
  const t = useTranslations('assistant.window')
  const list = useTranslations('assistant.list')
  const sessions = useSessionList(workspaceId)
  const chats = sessions.data?.pages.flatMap((page) => page.items) ?? []

  return (
    <Menu>
      <MenuTrigger asChild>
        <button type="button" data-no-drag aria-label={t('pick')} className={className}>
          <IconChevronDown />
        </button>
      </MenuTrigger>
      <MenuContent align="start" className="w-72">
        <MenuItem onSelect={() => onPick(null)}>
          <IconPlus />
          <span>{t('newChat')}</span>
        </MenuItem>
        <MenuSeparator />
        <MenuLabel>{list('label')}</MenuLabel>
        <div className="max-h-80 overflow-y-auto">
          {chats.length === 0 ? (
            <p className="m-0 px-2.5 py-2 text-body-small text-fg-muted">
              {sessions.error !== null ? list('loadFailed') : list('empty')}
            </p>
          ) : null}
          {chats.map((chat) => (
            <MenuItem key={chat.id} onSelect={() => onPick(chat.id)}>
              <span className="flex size-4 shrink-0 items-center justify-center">
                {chat.id === currentId ? <IconCheck /> : null}
              </span>
              <span className="min-w-0 flex-1 truncate">{chat.title}</span>
              {chat.state === 'active' ? null : (
                <span className="shrink-0 text-body-small text-fg-muted">
                  {list(chat.state === 'paused' ? 'paused' : 'ended')}
                </span>
              )}
            </MenuItem>
          ))}
          {sessions.hasNextPage ? (
            <MenuItem
              onSelect={(event) => {
                event.preventDefault()
                void sessions.fetchNextPage()
              }}
              className={cn('justify-center text-fg-muted')}
            >
              {list('loadMore')}
            </MenuItem>
          ) : null}
        </div>
      </MenuContent>
    </Menu>
  )
}
