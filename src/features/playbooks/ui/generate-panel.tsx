'use client'

import { useTranslations } from 'next-intl'
import { type FormEvent, type KeyboardEvent, type ReactNode, useState } from 'react'
import { Button } from '@/shared/ui/button'
import { Field } from '@/shared/ui/field'
import { Flash } from '@/shared/ui/flash'
import { IconSparkles } from '@/shared/ui/icon'
import { Panel } from '@/shared/ui/panel'
import { Textarea } from '@/shared/ui/textarea'
import { readGateFinding } from '../model/gate-findings'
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
  const [description, setDescription] = useState('')
  const { status, state } = generation

  if (status === undefined || !status.available) return null

  const remaining = Math.max(0, status.daily_limit - status.used)
  const generating = state.status === 'generating'
  const blank = description.trim().length === 0

  const submit = (event?: FormEvent): void => {
    event?.preventDefault()
    if (blank || generating) return
    generation.generate(description)
  }
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) submit()
  }

  return (
    <Panel className="flex flex-col gap-4 p-5">
      <div className="flex flex-col gap-1">
        <h2 className="m-0 inline-flex items-center gap-2 text-title-small">
          <span className="text-fg-accent">
            <IconSparkles />
          </span>
          {revising ? t('reviseTitle') : t('title')}
        </h2>
        <p className="m-0 text-body-medium text-fg-muted">
          {revising ? t('reviseSubtitle') : t('subtitle')}
        </p>
      </div>
      <form className="flex flex-col gap-3" onSubmit={submit}>
        <Field label={t('label')}>
          <Textarea
            value={description}
            minRows={3}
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
            {generating ? t('working') : t('remaining', { remaining, limit: status.daily_limit })}
          </span>
        </div>
      </form>
      <Outcome state={state} onUndo={generation.undo} />
    </Panel>
  )
}

function Outcome({ state, onUndo }: { state: GenerationState; onUndo(): void }): ReactNode {
  const t = useTranslations('playbooks.generate')
  const check = useTranslations('playbooks.check')

  if (state.status === 'idle' || state.status === 'generating') return null

  if (state.status === 'blocked') {
    return (
      <Flash tone="warning">
        {state.reason === 'noTarget' ? t('noTarget') : t('draftInvalid')}
      </Flash>
    )
  }

  if (state.status === 'error') {
    const { error } = state
    let message: string
    if (error.code === 'generation_refused') message = t('refused', { reason: error.message })
    else if (error.code === 'generation_failed') message = t('failed')
    else if (error.status === 429) message = t('quota')
    else message = t('unavailable')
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
          {state.notes.length === 0 ? null : (
            <div className="flex flex-col gap-1">
              <span className="text-body-small text-weight-medium">{t('notes')}</span>
              <ul className="m-0 flex list-disc flex-col gap-1 pl-5">
                {state.notes.map((note) => (
                  <li key={note} className="text-body-small">
                    {note}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <Button size="small" onClick={onUndo}>
            {t('undo')}
          </Button>
        </div>
      </Flash>
    </div>
  )
}
