'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { allows, useWorkspaceRole } from '@/features/workspaces'
import { routes } from '@/shared/config/routes'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import type { ApiError } from '@/shared/lib/http/api-error'
import { Button } from '@/shared/ui/button'
import { ChatComposer, ChatSendButton, COMPOSER_ACTION_CLASS } from '@/shared/ui/chat-composer'
import { Flash } from '@/shared/ui/flash'
import { IconMic, IconStop } from '@/shared/ui/icon'
import { Link } from '@/shared/ui/link'
import { Skeleton } from '@/shared/ui/skeleton'
import { composerGate } from '../model/allowance'
import { clearComposerDraft, peekComposerDraft } from '../model/composer-draft'
import { composerAction, MAX_MESSAGE } from '../model/composer-layout'
import { insertAtCaret } from '../model/insert-at-caret'
import { canRecord } from '../model/recorder'
import { useAssistantState, useAssistantSwitch } from '../model/use-assistant'
import type { Chat } from '../model/use-chat'
import { useCooldown } from '../model/use-cooldown'
import { useDictation } from '../model/use-dictation'
import { usePageContext } from '../model/use-page-context'
import {
  DictationAnnouncer,
  DictationControls,
  DictationFailure,
  type DictationNotice,
  isBusy,
} from './dictation-controls'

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
  if (error.code === 'ai_model_not_allowed' || error.code === 'ai_effort_unsupported') {
    return <Flash tone="warning">{t(error.code)}</Flash>
  }
  return <Flash tone="danger">{translateKey(root, errorCopyKey(error, 'generic'))}</Flash>
}

const DEFAULT_MAX_SECONDS = 120

export function Composer({
  chat,
  workspaceId,
  controls,
}: {
  chat: Chat
  workspaceId: string
  controls?: ReactNode
}): ReactNode {
  const t = useTranslations('assistant.composer')
  const dt = useTranslations('assistant.dictation')
  const state = useAssistantState(workspaceId)
  const [text, setText] = useState(() => peekComposerDraft() ?? '')
  const boxRef = useRef<HTMLTextAreaElement>(null)
  const cooldown = useCooldown(chat.sendError)
  const pageContext = usePageContext()
  const ended = chat.session?.state === 'ended'
  const unavailable = chat.sendError?.code === 'assistant_unavailable'
  const [notice, setNotice] = useState<DictationNotice>(null)
  const [pendingCaret, setPendingCaret] = useState<number | null>(null)
  const maxSeconds = state.data?.dictation?.max_seconds ?? DEFAULT_MAX_SECONDS

  const insertDictated = (spoken: string): void => {
    const box = boxRef.current
    const result = insertAtCaret(
      text,
      box?.selectionStart ?? text.length,
      box?.selectionEnd ?? text.length,
      spoken,
      MAX_MESSAGE,
    )
    setText(result.text)
    setPendingCaret(result.caret)
    setNotice(result.truncated ? 'truncated' : 'inserted')
  }
  const dictation = useDictation(workspaceId, { maxSeconds, onText: insertDictated })
  const { cancel: cancelDictation } = dictation
  const shown =
    !(chat.sessionId !== null && chat.loadState !== 'ready') &&
    !ended &&
    !unavailable &&
    state.data !== undefined &&
    composerGate(state.data) === null

  useEffect(() => {
    clearComposerDraft()
  }, [])

  useEffect(() => {
    if (!shown) cancelDictation()
  }, [shown, cancelDictation])

  useLayoutEffect(() => {
    if (pendingCaret === null) return
    const box = boxRef.current
    if (box) {
      box.focus()
      box.setSelectionRange(pendingCaret, pendingCaret)
    }
    setPendingCaret(null)
  }, [pendingCaret])

  if (chat.sessionId !== null && chat.loadState !== 'ready') return null

  if (ended) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 text-body-medium text-fg-muted">
        <span>{t('ended')}</span>
        <Link href={routes.home()}>{t('newChat')}</Link>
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
  const dictating = isBusy(dictation.phase)
  const canSend =
    trimmed.length > 0 &&
    trimmed.length <= MAX_MESSAGE &&
    !chat.sending &&
    cooldown === 0 &&
    !dictating
  const canDictate = canRecord() && state.data.dictation?.usable === true
  const action = composerAction(text, canDictate)

  const startDictation = (): void => {
    setNotice(null)
    dictation.start()
  }

  const submit = async (): Promise<void> => {
    if (!canSend) return
    const sent = await chat.send(trimmed, pageContext)
    if (sent) setText('')
  }

  return (
    <div className="flex flex-col gap-2">
      {chat.session?.state === 'paused' ? (
        <p className="m-0 text-body-small text-fg-muted">{t('continues')}</p>
      ) : null}
      {chat.sendError === null ? null : <SendError error={chat.sendError} cooldown={cooldown} />}
      {trimmed.length > MAX_MESSAGE ? (
        <p role="status" className="m-0 text-body-small text-fg-muted">
          {t('textTooLong', { limit: MAX_MESSAGE })}
        </p>
      ) : null}
      <DictationFailure dictation={dictation} />
      {notice === 'truncated' ? (
        <p className="m-0 text-body-small text-fg-muted">{dt('truncated')}</p>
      ) : null}
      <DictationAnnouncer dictation={dictation} maxSeconds={maxSeconds} notice={notice} />
      <ChatComposer
        controls={controls}
        inputRef={boxRef}
        label={t('label')}
        placeholder={t('placeholder')}
        maxLength={MAX_MESSAGE}
        value={text}
        onChange={setText}
        onSend={() => void submit()}
      >
        {chat.working ? (
          <Button
            size="small"
            leadingIcon={<IconStop />}
            disabled={chat.stopping}
            onClick={chat.stop}
          >
            {chat.stopping ? t('stopping') : t('stop')}
          </Button>
        ) : null}
        {dictating ? (
          <DictationControls dictation={dictation} maxSeconds={maxSeconds} />
        ) : action === 'dictate' ? (
          <button
            type="button"
            aria-label={t('dictate')}
            onClick={startDictation}
            className={`${COMPOSER_ACTION_CLASS} bg-transparent text-fg-muted hover:bg-hover hover:text-fg-default`}
          >
            <IconMic />
          </button>
        ) : (
          <ChatSendButton
            label={t('send')}
            enabled={canSend}
            sending={chat.sending}
            onSend={() => void submit()}
          />
        )}
      </ChatComposer>
    </div>
  )
}
