'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useRef, useState } from 'react'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import { ChatComposer, ChatSendButton } from '@/shared/ui/chat-composer'
import { Flash } from '@/shared/ui/flash'
import { IconSparkles } from '@/shared/ui/icon'
import type { ChatTurn } from '../model/chat'
import { readGateFinding } from '../model/gate-findings'
import { generationFailure, remainingToday } from '../model/generation-status'
import type { Generation, GenerationState } from '../model/use-generation'

export const MAX_DESCRIPTION_LENGTH = 2000

export function GeneratePanel({
  generation,
  revising,
}: {
  generation: Generation
  revising: boolean
}): ReactNode {
  const t = useTranslations('playbooks.generate')
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const [description, setDescription] = useState('')
  const { status, state } = generation

  if (status === undefined || !status.available) return null

  const remaining = remainingToday(status)
  const generating = state.status === 'generating'
  const canSend = description.trim().length > 0 && !generating && remaining !== 0

  const submit = (): void => {
    if (!canSend) return
    generation.generate(description)
    setDescription('')
  }

  const lead = generating ? t('working') : t('footnote')
  const facts = [
    remaining === null || status.daily_limit === null
      ? null
      : t('remaining', { remaining, limit: status.daily_limit }),
    status.model === null ? null : t('usesModel', { model: status.model }),
  ].filter((fact) => fact !== null)

  return (
    <section
      aria-label={t('heading')}
      className="flex flex-col gap-3 rounded-large border border-border-default bg-default p-3 shadow-[var(--shadow-resting-small)]"
    >
      <header className="flex items-center justify-between gap-2 px-1">
        <span className="inline-flex items-center gap-1.5 text-body-small text-fg-default text-weight-medium">
          <span className="text-fg-accent">
            <IconSparkles />
          </span>
          {t('heading')}
        </span>
        {generation.chat.length === 0 ? null : (
          <Button size="small" variant="invisible" onClick={generation.newChat}>
            {t('newConversation')}
          </Button>
        )}
      </header>
      {generation.chat.length === 0 ? null : <Conversation turns={generation.chat} />}
      <GenerationOutcome state={state} onUndo={generation.canUndo ? generation.undo : undefined} />
      <ChatComposer
        inputRef={inputRef}
        label={t('label')}
        placeholder={revising ? t('revisePlaceholder') : t('placeholder')}
        value={description}
        maxLength={MAX_DESCRIPTION_LENGTH}
        onChange={setDescription}
        onSend={submit}
      >
        <ChatSendButton label={t('send')} enabled={canSend} sending={generating} onSend={submit} />
      </ChatComposer>
      <div className="flex flex-col gap-0.5 px-1 text-body-small text-fg-muted">
        <p className="m-0">{lead}</p>
        {facts.map((fact) => (
          <p key={fact} className="m-0">
            {fact}
          </p>
        ))}
      </div>
    </section>
  )
}

function Conversation({ turns }: { turns: ChatTurn[] }): ReactNode {
  const t = useTranslations('playbooks.generate')
  return (
    <div className="flex max-h-64 flex-col gap-2 overflow-y-auto">
      <ol aria-label={t('conversation')} className="m-0 flex list-none flex-col gap-2 p-0">
        {turns.map((turn) => (
          <li
            key={turn.id}
            className={cn(
              'max-w-[85%] rounded-large px-3 py-2 text-body-small',
              turn.role === 'user'
                ? 'self-end bg-[var(--bgColor-neutral-muted)]'
                : 'self-start border border-border-default text-fg-muted',
            )}
          >
            <span className="sr-only">{t(turn.role === 'user' ? 'you' : 'model')}: </span>
            {turn.silent === undefined ? turn.content : t('updated', { count: turn.silent.steps })}
          </li>
        ))}
      </ol>
    </div>
  )
}

export function GenerationOutcome({
  state,
  onUndo,
}: {
  state: GenerationState
  onUndo?: (() => void) | undefined
}): ReactNode {
  const t = useTranslations('playbooks.generate')
  const check = useTranslations('playbooks.check')

  if (state.status === 'idle' || state.status === 'generating') return null

  if (state.status === 'blocked') {
    return <Flash tone="warning">{t(state.reason)}</Flash>
  }

  if (state.status === 'error') {
    const { error } = state
    let message: string
    if (error.code === 'generation_refused') message = t('refused', { reason: error.message })
    else if (error.code === 'generation_failed') message = t('failed')
    else message = t(generationFailure(error.code, error.status))
    return (
      <div aria-live="polite">
        <Flash tone="danger">{message}</Flash>
      </div>
    )
  }

  const findings = state.findings.map(readGateFinding)
  return (
    <div aria-live="polite">
      <Flash tone={findings.length === 0 ? 'success' : 'warning'}>
        <div className="flex flex-col items-start gap-2">
          <span className="text-weight-medium">
            {findings.length === 0
              ? t('done', { count: state.stepCount })
              : t('doneWithFindings', { count: findings.length })}
          </span>
          {findings.length === 0 ? null : (
            <ul className="m-0 flex list-none flex-col gap-1 p-0">
              {findings.map((finding) => (
                <li
                  key={`${finding.stepIndex}:${finding.field}:${finding.code}:${finding.message}`}
                >
                  <span className="text-weight-medium">
                    {finding.stepIndex === null
                      ? check('whole')
                      : check('step', { number: finding.stepIndex + 1 })}
                  </span>
                  <span className="ml-1">{finding.message}</span>
                </li>
              ))}
            </ul>
          )}
          {onUndo === undefined ? null : (
            <Button size="small" onClick={onUndo}>
              {t('undo')}
            </Button>
          )}
        </div>
      </Flash>
    </div>
  )
}
