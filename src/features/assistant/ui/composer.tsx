'use client'

import { useTranslations } from 'next-intl'
import {
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { allows, useWorkspaceRole } from '@/features/workspaces'
import { routes } from '@/shared/config/routes'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import type { ApiError } from '@/shared/lib/http/api-error'
import { Button } from '@/shared/ui/button'
import { Flash } from '@/shared/ui/flash'
import { IconArrowUp, IconMic, IconStop } from '@/shared/ui/icon'
import { Link } from '@/shared/ui/link'
import { Skeleton } from '@/shared/ui/skeleton'
import { Spinner } from '@/shared/ui/spinner'
import { composerGate } from '../model/allowance'
import { clearComposerDraft, peekComposerDraft } from '../model/composer-draft'
import { composerAction, composerSize } from '../model/composer-layout'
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

export const MAX_MESSAGE = 4000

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

const ACTION_BUTTON =
  'flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 transition-colors duration-[var(--duration-fast)] ease-[var(--easing)] aria-disabled:cursor-not-allowed'

function useAutoHeight(text: string): RefObject<HTMLTextAreaElement | null> {
  const ref = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(() => {
    const box = ref.current
    if (!box) return
    box.style.height = 'auto'
    if (text.length === 0) {
      box.style.height = ''
      box.style.overflowY = 'hidden'
      return
    }
    const size = composerSize(box.scrollHeight, window.innerHeight)
    box.style.height = `${size.height}px`
    box.style.overflowY = size.scrolls ? 'auto' : 'hidden'
  }, [text])
  return ref
}

const DEFAULT_MAX_SECONDS = 120

export function Composer({ chat, workspaceId }: { chat: Chat; workspaceId: string }): ReactNode {
  const t = useTranslations('assistant.composer')
  const dt = useTranslations('assistant.dictation')
  const state = useAssistantState(workspaceId)
  const [text, setText] = useState(() => peekComposerDraft() ?? '')
  const boxRef = useAutoHeight(text)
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
  }, [pendingCaret, boxRef])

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
  const canSend = trimmed.length > 0 && !chat.sending && cooldown === 0 && !dictating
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
      <DictationFailure dictation={dictation} />
      {notice === 'truncated' ? (
        <p className="m-0 text-body-small text-fg-muted">{dt('truncated')}</p>
      ) : null}
      <DictationAnnouncer dictation={dictation} maxSeconds={maxSeconds} notice={notice} />
      <div className="flex items-end gap-2 rounded-xlarge border border-border-default bg-control p-2 shadow-[var(--shadow-resting-medium)] transition-[border-color,box-shadow] duration-[var(--duration-fast)] ease-[var(--easing)] focus-within:border-[var(--borderColor-accent-emphasis)] focus-within:shadow-[0_0_0_3px_var(--focus-ringColor)]">
        <textarea
          ref={boxRef}
          rows={1}
          aria-label={t('label')}
          placeholder={t('placeholder')}
          maxLength={MAX_MESSAGE}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={onKeyDown}
          className="block min-w-0 flex-1 resize-none self-stretch border-0 bg-transparent px-2 py-1 text-body-medium text-fg-default placeholder:text-fg-subtle focus:outline-none focus-visible:border-transparent focus-visible:shadow-none!"
        />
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
            className={`${ACTION_BUTTON} bg-transparent text-fg-muted hover:bg-hover hover:text-fg-default`}
          >
            <IconMic />
          </button>
        ) : (
          <button
            type="button"
            aria-label={t('send')}
            aria-disabled={!canSend}
            onClick={() => void submit()}
            className={`${ACTION_BUTTON} ${
              canSend
                ? 'bg-[var(--button-primary-bgColor-rest)] text-[var(--button-primary-fgColor)] hover:bg-[var(--button-primary-bgColor-hover)]'
                : 'bg-[var(--control-bgColor-disabled)] text-fg-disabled'
            }`}
          >
            {chat.sending ? <Spinner /> : <IconArrowUp />}
          </button>
        )}
      </div>
    </div>
  )
}
