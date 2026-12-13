'use client'

import { type ReactNode, useEffect, useEffectEvent, useRef, useState } from 'react'
import {
  AssistantStatus,
  CardRendererProvider,
  type Chat,
  type ChatMode,
  Composer,
  Conversation,
  lastChoice,
  offeredMode,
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

type Picked<T> = { sessionId: string | null; value: T } | null

export function AssistantPage({
  sessionId,
  mode,
}: {
  sessionId: string | null
  mode?: AssistantMode | undefined
}): ReactNode {
  const router = useRouter()
  const [pickedMode, setPickedMode] = useState<Picked<ChatMode>>(null)
  const [pickedTargets, setPickedTargets] = useState<Picked<OsTargetValue[]>>(null)
  const startsInPlaybook = sessionId === null && mode === 'playbook'
  const [handedOver] = useState(() => (startsInPlaybook ? peekAssistantStart() : null))
  const handOverSent = useRef(false)
  const chat = useChat(
    sessionId,
    startsInPlaybook
      ? {
          onCreated: (session) =>
            router.replace(routes.assistantChat(session.id, { mode: 'playbook' })),
        }
      : undefined,
  )
  const parts = chat.parts?.parts ?? []
  const previous = lastChoice(parts)
  const { current, workspaces } = useCurrentWorkspace()
  const switchWorkspace = useSwitchWorkspace()
  const chatWorkspaceId = chat.session?.workspace_id ?? null
  const workspaceId = chatWorkspaceId ?? current?.id ?? null
  const assistant = useAssistantState(workspaceId)
  const modes = assistant.data?.modes ?? ['normal']

  const wanted =
    pickedMode?.sessionId === sessionId
      ? pickedMode.value
      : (previous?.mode ?? (mode === 'playbook' ? 'playbook' : 'normal'))
  const activeMode = assistant.data === undefined ? wanted : offeredMode(wanted, modes)
  const targets =
    pickedTargets?.sessionId === sessionId
      ? pickedTargets.value
      : startTargets(previous?.targets ?? handedOver?.targets)
  const playbookMode = activeMode === 'playbook'
  const activeChat: Chat = {
    ...chat,
    send: (text, context) =>
      chat.send(text, context, playbookMode ? { mode: activeMode, targets } : { mode: activeMode }),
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
              controls={
                <AssistantComposeOptions
                  mode={activeMode}
                  modes={modes}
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
