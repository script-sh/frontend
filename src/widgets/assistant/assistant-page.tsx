'use client'

import { type ReactNode, useEffect, useEffectEvent, useRef, useState } from 'react'
import {
  AssistantStatus,
  CardRendererProvider,
  type Chat,
  Composer,
  Conversation,
  chatChoiceOf,
  lastChoice,
  ModelPicker,
  useChat,
  useChatChoice,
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
  const { choice, status, pick } = useChatChoice({
    workspaceId,
    sessionId,
    previous,
    startInPlaybook: startsInPlaybook,
    startTargets: handedOver?.targets ?? null,
  })
  const modes = status?.modes ?? ['normal']
  const targets = startTargets(choice.targets ?? undefined)
  const playbookMode = choice.mode === 'playbook'
  const activeChat: Chat = {
    ...chat,
    send: (text, context) =>
      chat.send(text, context, chatChoiceOf(playbookMode ? { ...choice, targets } : choice)),
  }

  const sendHandedOver = useEffectEvent((text: string) => {
    void activeChat.send(text, null)
  })

  useEffect(() => {
    clearAssistantStart()
  }, [])

  useEffect(() => {
    if (handedOver === null || handOverSent.current || workspaceId === null) return
    if (status === undefined) return
    handOverSent.current = true
    sendHandedOver(handedOver.text)
  }, [handedOver, workspaceId, status])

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
                  mode={choice.mode}
                  modes={modes}
                  targets={targets}
                  disabled={chat.sending}
                  onModeChange={(value) => pick({ mode: value })}
                  onTargetsChange={(value) => pick({ targets: value })}
                >
                  {status === undefined ? null : (
                    <ModelPicker
                      status={status}
                      choice={choice}
                      disabled={chat.sending}
                      onModelChange={(model) => pick({ model })}
                      onEffortChange={(effort) => pick({ effort })}
                    />
                  )}
                </AssistantComposeOptions>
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
