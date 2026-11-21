'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useEffect } from 'react'
import {
  CardRendererProvider,
  type Chat,
  Composer,
  Conversation,
  chatIdOfPath,
  isAssistantPath,
  setPanelChat,
  setPanelOpen,
  useAssistantPrefs,
  useChat,
  useLiveNavigation,
  useWindowPosition,
} from '@/features/assistant'
import { useSession } from '@/features/session'
import { useCurrentWorkspace } from '@/features/workspaces'
import { routes } from '@/shared/config/routes'
import { usePathname, useRouter } from '@/shared/i18n/navigation'
import { useSpotlightHost } from '@/shared/lib/spotlight/use-spotlight-host'
import { IconClose, IconExpand, IconSparkle } from '@/shared/ui/icon'
import { renderCard } from './cards'

const HEADER_BUTTON =
  'flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-medium border-0 bg-transparent text-fg-muted transition-colors duration-[var(--duration-fast)] ease-[var(--easing)] hover:bg-hover hover:text-fg-default'

function FloatingWindow({
  chat,
  workspaceId,
  onClose,
}: {
  chat: Chat
  workspaceId: string
  onClose: () => void
}): ReactNode {
  const t = useTranslations('assistant.window')
  const router = useRouter()
  const { position, size, handle } = useWindowPosition()
  const title = chat.session?.title ?? t('newChat')

  return (
    <section
      aria-label={t('label')}
      style={{ left: position.x, top: position.y, width: size.width, height: size.height }}
      className="fixed z-40 flex flex-col overflow-hidden rounded-xlarge border border-border-default bg-default shadow-[var(--shadow-floating-small)]"
    >
      <div
        onPointerDown={handle.onPointerDown}
        onPointerMove={handle.onPointerMove}
        onPointerUp={handle.onPointerUp}
        onPointerCancel={handle.onPointerCancel}
        className="flex shrink-0 cursor-grab touch-none select-none items-center gap-2 border-border-muted border-b px-3 py-2 active:cursor-grabbing"
      >
        <button
          type="button"
          aria-label={`${title}. ${t('move')}`}
          onKeyDown={handle.onKeyDown}
          className="flex min-w-0 flex-1 cursor-[inherit] items-center gap-2 rounded-medium border-0 bg-transparent p-0 text-left text-fg-default"
        >
          <IconSparkle />
          <span className="min-w-0 flex-1 truncate text-body-medium text-weight-semibold">
            {title}
          </span>
        </button>
        <button
          type="button"
          data-no-drag
          aria-label={t('expand')}
          className={HEADER_BUTTON}
          onClick={() =>
            router.push(
              chat.sessionId === null ? routes.home() : routes.assistantChat(chat.sessionId),
            )
          }
        >
          <IconExpand />
        </button>
        <button
          type="button"
          data-no-drag
          aria-label={t('close')}
          className={HEADER_BUTTON}
          onClick={onClose}
        >
          <IconClose />
        </button>
      </div>
      <CardRendererProvider value={renderCard}>
        <Conversation chat={chat} compact />
      </CardRendererProvider>
      <div className="flex shrink-0 flex-col gap-2 px-3 pt-2 pb-3">
        <Composer chat={chat} workspaceId={workspaceId} />
      </div>
    </section>
  )
}

function ReopenButton({ onOpen }: { onOpen: () => void }): ReactNode {
  const t = useTranslations('assistant.window')
  return (
    <button
      type="button"
      aria-label={t('open')}
      onClick={onOpen}
      className="fixed right-6 bottom-6 z-40 flex size-12 cursor-pointer items-center justify-center rounded-full border-0 bg-[var(--button-primary-bgColor-rest)] text-[var(--button-primary-fgColor)] shadow-[var(--shadow-floating-small)] transition-colors duration-[var(--duration-fast)] ease-[var(--easing)] hover:bg-[var(--button-primary-bgColor-hover)]"
    >
      <IconSparkle size={24} />
    </button>
  )
}

export function AssistantFloat(): ReactNode {
  useSpotlightHost()
  const pathname = usePathname()
  const session = useSession()
  const { current } = useCurrentWorkspace()
  const userId = session.user?.id ?? null
  const prefs = useAssistantPrefs(userId)
  const onAssistant = isAssistantPath(pathname)
  const workspaceId = current?.id ?? null
  const windowChatId = workspaceId === null ? null : (prefs.panelChat[workspaceId] ?? null)
  const chatId = chatIdOfPath(pathname) ?? windowChatId
  const chat = useChat(chatId, {
    onCreated: (created) => setPanelChat(userId, created.workspace_id, created.id),
  })
  useLiveNavigation(chat)

  useEffect(() => {
    if (onAssistant) setPanelOpen(userId, false)
  }, [onAssistant, userId])

  const gone = chat.loadState === 'not-found' && chatId === windowChatId
  useEffect(() => {
    if (gone && workspaceId !== null) setPanelChat(userId, workspaceId, null)
  }, [gone, workspaceId, userId])

  if (onAssistant || userId === null || workspaceId === null) return null
  if (!prefs.panelOpen) return <ReopenButton onOpen={() => setPanelOpen(userId, true)} />
  return (
    <FloatingWindow
      chat={chat}
      workspaceId={chat.session?.workspace_id ?? workspaceId}
      onClose={() => setPanelOpen(userId, false)}
    />
  )
}
