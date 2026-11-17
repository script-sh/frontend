'use client'

import { useTranslations } from 'next-intl'
import { type KeyboardEvent, type ReactNode, useEffect, useState } from 'react'
import { allows, useWorkspaceRole } from '@/features/workspaces'
import { routes } from '@/shared/config/routes'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import type { ApiError } from '@/shared/lib/http/api-error'
import { Button } from '@/shared/ui/button'
import { Flash } from '@/shared/ui/flash'
import { IconArrowUp, IconStop } from '@/shared/ui/icon'
import { Link } from '@/shared/ui/link'
import { Skeleton } from '@/shared/ui/skeleton'
import { Textarea } from '@/shared/ui/textarea'
import { composerGate } from '../model/allowance'
import { useAssistantState, useAssistantSwitch } from '../model/use-assistant'
import type { Chat } from '../model/use-chat'

export const MAX_MESSAGE = 4000

function useCooldown(error: ApiError | null): number {
  const [left, setLeft] = useState(0)
  useEffect(() => {
    if (error === null || error.code !== 'assistant_rate_limited') {
      setLeft(0)
      return undefined
    }
    const total = error.retryAfterSeconds ?? 1
    const end = Date.now() + total * 1000
    setLeft(total)
    const timer = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((end - Date.now()) / 1000))
      setLeft(remaining)
      if (remaining === 0) clearInterval(timer)
    }, 1000)
    return () => clearInterval(timer)
  }, [error])
  return left
}

function Gate({ workspaceId }: { workspaceId: string }): ReactNode {
  const t = useTranslations('assistant.gate')
  const state = useAssistantState(workspaceId)
  const turnOn = useAssistantSwitch(workspaceId)
  const role = useWorkspaceRole(workspaceId)
  const manager = allows(role, 'manage')
  const gate = state.data === undefined ? null : composerGate(state.data)
  if (gate === null) return null
  return (
    <Flash tone="info">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span>{t(gate)}</span>
        {manager && gate === 'off' ? (
          <Button variant="primary" loading={turnOn.isPending} onClick={() => turnOn.mutate(true)}>
            {t('turnOn')}
          </Button>
        ) : null}
        {manager && gate !== 'off' ? (
          <Link href={routes.workspace(workspaceId, { tab: 'ai' })}>{t('aiTab')}</Link>
        ) : null}
      </div>
    </Flash>
  )
}

function SendError({ error, cooldown }: { error: ApiError; cooldown: number }): ReactNode {
  const t = useTranslations('assistant.composer')
  const root = useTranslations()
  if (error.code === 'assistant_rate_limited') {
    return cooldown > 0 ? (
      <Flash tone="warning">{t('rateLimited', { seconds: cooldown })}</Flash>
    ) : null
  }
  return <Flash tone="danger">{translateKey(root, errorCopyKey(error, 'generic'))}</Flash>
}

export function Composer({ chat, workspaceId }: { chat: Chat; workspaceId: string }): ReactNode {
  const t = useTranslations('assistant.composer')
  const state = useAssistantState(workspaceId)
  const [text, setText] = useState('')
  const cooldown = useCooldown(chat.sendError)
  const ended = chat.session?.state === 'ended'
  const unavailable = chat.sendError?.code === 'assistant_unavailable'

  if (chat.sessionId !== null && chat.loadState !== 'ready') return null

  if (ended) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 text-body-medium text-fg-muted">
        <span>{t('ended')}</span>
        <Link href={routes.assistant()}>{t('newChat')}</Link>
      </div>
    )
  }

  if (state.data === undefined) {
    return state.isError ? (
      <Flash tone="danger">{t('stateFailed')}</Flash>
    ) : (
      <Skeleton height={72} />
    )
  }

  if (unavailable) return <Flash tone="warning">{t('unavailable')}</Flash>

  if (composerGate(state.data) !== null) return <Gate workspaceId={workspaceId} />

  const trimmed = text.trim()
  const canSend = trimmed.length > 0 && !chat.sending && cooldown === 0

  const submit = async (): Promise<void> => {
    if (!canSend) return
    const sent = await chat.send(trimmed, null)
    if (sent) setText('')
  }

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
    event.preventDefault()
    void submit()
  }

  return (
    <div className="flex flex-col gap-2">
      {chat.session?.state === 'paused' ? (
        <p className="m-0 text-body-small text-fg-muted">{t('continues')}</p>
      ) : null}
      {chat.sendError === null ? null : <SendError error={chat.sendError} cooldown={cooldown} />}
      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <Textarea
            aria-label={t('label')}
            placeholder={t('placeholder')}
            minRows={2}
            maxLength={MAX_MESSAGE}
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={onKeyDown}
            className="max-h-60 resize-none"
          />
        </div>
        {chat.working ? (
          <Button leadingIcon={<IconStop />} disabled={chat.stopping} onClick={chat.stop}>
            {chat.stopping ? t('stopping') : t('stop')}
          </Button>
        ) : null}
        <Button
          variant="primary"
          leadingIcon={<IconArrowUp />}
          loading={chat.sending}
          disabled={!canSend}
          onClick={() => void submit()}
        >
          {t('send')}
        </Button>
      </div>
    </div>
  )
}
