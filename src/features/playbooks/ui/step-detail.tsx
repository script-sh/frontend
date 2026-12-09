'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { describeStep } from '../model/describe-step'
import { sentenceStep } from '../model/draft-sentence'
import type { StepIssueView } from '../model/playbook-error'
import type { StepDraft } from '../model/step-draft'
import type { EditorAction } from '../model/use-playbook-draft'
import { ActionChoice } from './action-choice'
import { ModuleMark } from './module-mark'
import { StepSentenceText } from './read-only-step'
import { StepActions } from './step-actions'
import { StepFields } from './step-fields'

export type StepDetailProps = {
  step: StepDraft
  index: number
  total: number
  issues: ReadonlyMap<string, StepIssueView>
  dispatch(action: EditorAction): void
  onMove(key: string, to: number): void
  onDuplicate(): void
  onRemove(): void
}

export function StepDetail({
  step,
  index,
  total,
  issues,
  dispatch,
  onMove,
  onDuplicate,
  onRemove,
}: StepDetailProps): ReactNode {
  const t = useTranslations('playbooks.editor')
  const modules = useTranslations('playbooks.modules')
  const filled = describeStep(step).trim() !== ''

  return (
    <section
      aria-label={t('step', { position: index + 1 })}
      className="preview-in rounded-large border border-border-default bg-default shadow-[var(--shadow-resting-small)]"
    >
      <header className="flex items-start gap-3 border-border-muted border-b px-5 py-4">
        <ModuleMark module={step.payload.module} />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-body-small text-fg-subtle">
            {t('stepOf', { position: index + 1, total })} · {modules(step.payload.module)}
          </span>
          <span className="break-words text-title-small text-fg-default">
            {filled ? <StepSentenceText step={sentenceStep(step, index)} /> : t('fillIn')}
          </span>
        </div>
        <StepActions
          position={index + 1}
          total={total}
          onDuplicate={onDuplicate}
          onRemove={onRemove}
          onMoveUp={() => onMove(step.key, index - 1)}
          onMoveDown={() => onMove(step.key, index + 1)}
        />
      </header>
      <div className="flex flex-col gap-5 px-5 pt-5 pb-2">
        <ActionChoice
          payload={step.payload}
          onChange={(state) => dispatch({ type: 'patchPayload', key: step.key, patch: { state } })}
        />
        <StepFields step={step} index={index} issues={issues} dispatch={dispatch} />
      </div>
    </section>
  )
}
