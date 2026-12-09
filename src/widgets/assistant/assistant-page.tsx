'use client'

import { type ReactNode, useEffect, useEffectEvent, useRef, useState } from 'react'
import {
  type AssistantAccessMode,
  AssistantStatus,
  CardRendererProvider,
  type Chat,
  Composer,
  Conversation,
  isAutoApplyCommand,
  lastPlaybookMessage,
  MAX_PLAYBOOK_MESSAGE,
  playbookMessage,
  useAssistantState,
  useChat,
} from '@/features/assistant'
import { asTargets, OS_TARGETS, type OsTargetValue } from '@/features/playbooks'
import { useCurrentWorkspace, useSwitchWorkspace } from '@/features/workspaces'
import { type AssistantMode, routes } from '@/shared/config/routes'
import { useRouter } from '@/shared/i18n/navigation'
import { clearAssistantStart, peekAssistantStart } from '@/shared/lib/assistant-handoff'
import { AssistantComposeOptions } from './assistant-compose-options'
import { renderCard } from './cards'

export function AssistantPage({
  sessionId,
  mode,
}: {
  sessionId: string | null
  mode?: AssistantMode | undefined
}): ReactNode {
  const router = useRouter()
  const [pickedMode, setPickedMode] = useState<{
    sessionId: string | null
    value: AssistantMode
  } | null>(null)
  const modeHere =
    pickedMode !== null && pickedMode.sessionId === sessionId ? pickedMode.value : undefined
  const [pickedAccess, setPickedAccess] = useState<{
    sessionId: string | null
    value: AssistantAccessMode
  } | null>(null)
  const firstPlaybookTurn = sessionId === null && (modeHere ?? mode) === 'playbook'
  const [handedOver] = useState(() =>
    sessionId === null && mode === 'playbook' ? peekAssistantStart() : null,
  )
  const handOverSent = useRef(false)
  const chat = useChat(
    sessionId,
    firstPlaybookTurn
      ? {
          onCreated: (session) =>
            router.replace(routes.assistantChat(session.id, { mode: 'playbook' })),
        }
      : undefined,
  )
  const parts = chat.parts?.parts ?? []
  const lastMessage = parts.filter((part) => part.role === 'person' && part.kind === 'text').at(-1)
  const lastAccess = lastMessage?.kind === 'text' ? lastMessage.accessMode : undefined
  const access =
    pickedAccess?.sessionId === sessionId ? pickedAccess.value : (lastAccess ?? 'normal')
  const previous = lastPlaybookMessage(parts)
  const hasHistory = parts.some(
    (part) => part.role === 'person' && part.kind === 'text' && !isAutoApplyCommand(part.text),
  )
  const activeMode =
    modeHere ?? (hasHistory ? (previous === null ? 'general' : 'playbook') : (mode ?? 'general'))
  const [pickedTargets, setPickedTargets] = useState<{
    sessionId: string | null
    value: OsTargetValue[]
  } | null>(null)
  const targets =
    pickedTargets !== null && pickedTargets.sessionId === sessionId
      ? pickedTargets.value
      : (previous?.targets ?? startTargets(handedOver?.targets))
  const playbookMode = activeMode === 'playbook'
  const { current, workspaces } = useCurrentWorkspace()
  const switchWorkspace = useSwitchWorkspace()
  const chatWorkspaceId = chat.session?.workspace_id ?? null
  const workspaceId = chatWorkspaceId ?? current?.id ?? null

  const assistant = useAssistantState(workspaceId)
  const accessModes = assistant.data?.access_modes ?? ['normal']
  const blocked = access !== 'normal' && (assistant.isError || !accessModes.includes(access))
  const activeChat: Chat = {
    ...chat,
    send: (text, context) => {
      if (blocked || (playbookMode && text.trim().length > MAX_PLAYBOOK_MESSAGE)) {
        return Promise.resolve(false)
      }
      const applyCommand = access === 'auto' && isAutoApplyCommand(text)
      const request =
        playbookMode && !applyCommand ? playbookMessage(text, targets) : { text, context }
      return access === 'normal'
        ? chat.send(request.text, request.context)
        : chat.send(request.text, request.context, access)
    },
  }

  const sendHandedOver = useEffectEvent((text: string) => {
    void activeChat.send(text, null)
  })

  useEffect(() => {
    clearAssistantStart()
  }, [])

  useEffect(() => {
    if (handedOver === null || handOverSent.current || workspaceId === null) return
    if (assistant.data === undefined) return
    handOverSent.current = true
    sendHandedOver(handedOver.text)
  }, [handedOver, workspaceId, assistant.data])

  useEffect(() => {
    if (chatWorkspaceId === null || current === undefined || chatWorkspaceId === current.id) return
    if (workspaces?.some((workspace) => workspace.id === chatWorkspaceId)) {
      switchWorkspace(chatWorkspaceId)
    }
  }, [chatWorkspaceId, current, workspaces, switchWorkspace])

  return (
    <div className="flex h-[calc(100dvh_-_var(--header-height))] min-h-0 flex-col md:h-dvh">
      <section className="flex min-h-0 min-w-0 flex-1 flex-col">
        <CardRendererProvider value={renderCard}>
          <Conversation chat={activeChat} playbookMode={playbookMode} />
        </CardRendererProvider>
        <div className="mx-auto flex w-full max-w-[var(--container-md)] flex-col gap-2 px-6 pt-2 pb-5">
          {workspaceId === null ? null : (
            <Composer
              chat={activeChat}
              workspaceId={workspaceId}
              maxLength={playbookMode ? MAX_PLAYBOOK_MESSAGE : undefined}
              accessBlocked={blocked}
              controls={
                <AssistantComposeOptions
                  mode={activeMode}
                  access={access}
                  accessModes={accessModes}
                  accessBlocked={blocked}
                  onAccessChange={(value) => setPickedAccess({ sessionId, value })}
                  targets={targets}
                  disabled={chat.sending}
                  onModeChange={(value) => setPickedMode({ sessionId, value })}
                  onTargetsChange={(value) => setPickedTargets({ sessionId, value })}
                />
              }
            />
          )}
          {workspaceId === null ? null : <AssistantStatus workspaceId={workspaceId} />}
        </div>
      </section>
    </div>
  )
}

function startTargets(targets: readonly string[] | undefined): OsTargetValue[] {
  const picked = asTargets(targets ?? [])
  return picked.length === 0 ? [...OS_TARGETS] : picked
}
