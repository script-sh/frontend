'use client'

import { useTranslations } from 'next-intl'
import { type FormEvent, type KeyboardEvent, type ReactNode, useState } from 'react'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import { Field } from '@/shared/ui/field'
import { Flash } from '@/shared/ui/flash'
import { IconSparkles } from '@/shared/ui/icon'
import { Panel } from '@/shared/ui/panel'
import { Textarea } from '@/shared/ui/textarea'
import type { ChatTurn } from '../model/chat'
import { readGateFinding } from '../model/gate-findings'
import { generationFailure, remainingToday } from '../model/generation-status'
import type { Generation, GenerationState } from '../model/use-generation'

export const MAX_DESCRIPTION_LENGTH = 2000

export function GeneratePanel({
  generation,
  revising,
  compact = false,
}: {
  generation: Generation
  revising: boolean
  compact?: boolean
}): ReactNode {
  const t = useTranslations('playbooks.generate')
  const [description, setDescription] = useState('')
  const { status, state } = generation

  if (status === undefined || !status.available) return null

  const remaining = remainingToday(status)
  const generating = state.status === 'generating'
  const blank = description.trim().length === 0

  const submit = (event?: FormEvent): void => {
    event?.preventDefault()
    if (blank || generating) return
    generation.generate(description)
    setDescription('')
  }
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) submit()
  }

  return (
    <Panel className={cn('flex flex-col', compact ? 'gap-3 p-4' : 'gap-4 p-5')}>
      <div className="flex flex-col gap-1">
        <h2 className="m-0 inline-flex items-center gap-2 text-title-small">
          <span className="text-fg-accent">
            <IconSparkles />
          </span>
          {revising ? t('reviseTitle') : t('title')}
        </h2>
        {compact ? null : (
          <p className="m-0 text-body-medium text-fg-muted">
            {revising ? t('reviseSubtitle') : t('subtitle')}
          </p>
        )}
      </div>
      {generation.chat.length === 0 ? null : (
        <Conversation turns={generation.chat} onNew={generation.newChat} />
      )}
      <form className="flex flex-col gap-3" onSubmit={submit}>
        <Field label={t('label')} hideLabel={compact}>
          <Textarea
            value={description}
            minRows={compact ? 2 : 3}
            maxLength={MAX_DESCRIPTION_LENGTH}
            placeholder={revising ? t('revisePlaceholder') : t('placeholder')}
            disabled={generating}
            onChange={(event) => setDescription(event.target.value)}
            onKeyDown={onKeyDown}
          />
        </Field>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="submit"
            variant="primary"
            loading={generating}
            disabled={blank || remaining === 0}
          >
            {revising ? t('revise') : t('submit')}
          </Button>
          <span className="text-body-small text-fg-muted">
            {generating
              ? t('working')
              : remaining === null || status.daily_limit === null
                ? null
                : t('remaining', { remaining, limit: status.daily_limit })}
          </span>
          {status.model === null ? null : (
            <span className="text-body-small text-fg-muted">
              {t('usesModel', { model: status.model })}
            </span>
          )}
        </div>
      </form>
      <GenerationOutcome state={state} onUndo={generation.canUndo ? generation.undo : undefined} />
    </Panel>
  )
}

function Conversation({ turns, onNew }: { turns: ChatTurn[]; onNew(): void }): ReactNode {
  const t = useTranslations('playbooks.generate')
  return (
    <div className="flex flex-col gap-2">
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
      <div>
        <Button size="small" variant="invisible" onClick={onNew}>
          {t('newConversation')}
        </Button>
      </div>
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
