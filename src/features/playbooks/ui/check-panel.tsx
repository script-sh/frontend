'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { translateKey } from '@/shared/i18n/translate-key'
import { cn } from '@/shared/lib/cn'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { Button } from '@/shared/ui/button'
import { CopyCorner } from '@/shared/ui/copy-block'
import { Flash } from '@/shared/ui/flash'
import { IconAlert, IconCircle, IconCircleCheck } from '@/shared/ui/icon'
import { Spinner } from '@/shared/ui/spinner'
import {
  CHECK_KINDS,
  type CheckKind,
  checkKindOf,
  collapseRepeats,
  countByKind,
  distinctFindings,
  groupByStep,
} from '../model/check-groups'
import { sentenceStep } from '../model/draft-sentence'
import type { StepDraft } from '../model/step-draft'
import type { CheckState } from '../model/use-playbook-editor'
import { StepSentenceText } from './read-only-step'

type CheckPanelProps = {
  state: CheckState
  steps: readonly StepDraft[]
  onCheck(): void
  onOpenStep(index: number): void
}

export function CheckPanel({ state, steps, onCheck, onOpenStep }: CheckPanelProps): ReactNode {
  const t = useTranslations('playbooks.check')
  const root = useTranslations()
  const counts = state.status === 'failed' ? countByKind(distinctFindings(state.findings)) : null

  return (
    <div className="grid grid-cols-[340px_minmax(0,1fr)] items-start gap-6">
      <aside className="flex flex-col gap-4 rounded-large border border-border-default bg-default p-4 shadow-[var(--shadow-resting-small)]">
        <div className="flex flex-col gap-1">
          <h2 className="m-0 text-body-medium text-weight-semibold">{t('heading')}</h2>
          <p className="m-0 text-body-small text-fg-muted">{t('intro')}</p>
        </div>
        <ul aria-label={t('heading')} className="m-0 flex list-none flex-col gap-3 p-0">
          {CHECK_KINDS.map((kind) => (
            <CheckItem key={kind} kind={kind} state={state} problems={counts?.[kind] ?? 0} />
          ))}
        </ul>
        <Button
          variant="primary"
          onClick={onCheck}
          disabled={state.status === 'checking'}
          className="self-start"
        >
          {state.status === 'idle' ? t('checkNow') : t('checkAgain')}
        </Button>
      </aside>

      <div aria-live="polite" className="flex min-w-0 flex-col gap-3">
        {state.status === 'idle' ? (
          <p className="m-0 rounded-large border border-border-default border-dashed px-5 py-8 text-center text-body-medium text-fg-muted">
            {t('idle')}
          </p>
        ) : null}
        {state.status === 'checking' ? (
          <div className="flex items-center gap-2 px-1 py-4 text-body-medium text-fg-muted">
            <Spinner />
            {t('checking')}
          </div>
        ) : null}
        {state.status === 'error' ? (
          <Flash tone="danger">
            {state.error.status === 503
              ? t('unavailable')
              : translateKey(root, errorCopyKey(state.error, 'generic'))}
          </Flash>
        ) : null}
        {state.status === 'failed' ? (
          <Findings state={state} steps={steps} onOpenStep={onOpenStep} />
        ) : null}
        {state.status === 'passed' ? (
          <Passed script={state.script} variables={state.variables} />
        ) : null}
      </div>
    </div>
  )
}

function CheckItem({
  kind,
  state,
  problems,
}: {
  kind: CheckKind
  state: CheckState
  problems: number
}): ReactNode {
  const t = useTranslations('playbooks.check')
  const done = state.status === 'passed' || (state.status === 'failed' && problems === 0)
  const failed = state.status === 'failed' && problems > 0

  return (
    <li className="flex gap-3">
      <span
        className={cn(
          'mt-0.5 shrink-0',
          done && 'text-[var(--fgColor-success)]',
          failed && 'text-[var(--fgColor-danger)]',
          !done && !failed && 'text-fg-subtle',
        )}
      >
        {failed ? (
          <IconAlert size={16} />
        ) : done ? (
          <IconCircleCheck size={16} />
        ) : (
          <IconCircle size={16} />
        )}
      </span>
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-body-small text-weight-medium">
          {t(`kinds.${kind}.title`)}
          {failed ? (
            <span className="ml-2 text-[var(--fgColor-danger)]">
              {t('problems', { count: problems })}
            </span>
          ) : null}
        </span>
        <span className="text-body-small text-fg-muted">{t(`kinds.${kind}.hint`)}</span>
      </div>
    </li>
  )
}

function Findings({
  state,
  steps,
  onOpenStep,
}: {
  state: Extract<CheckState, { status: 'failed' }>
  steps: readonly StepDraft[]
  onOpenStep(index: number): void
}): ReactNode {
  const t = useTranslations('playbooks.check')
  const findings = distinctFindings(state.findings)

  return (
    <>
      <p className="m-0 px-1 text-body-medium text-weight-medium">
        {t('failed', { count: findings.length })}
      </p>
      {groupByStep(findings).map((group) => {
        const step = group.stepIndex === null ? undefined : steps[group.stepIndex]
        return (
          <section
            key={group.stepIndex ?? 'whole'}
            aria-label={
              group.stepIndex === null ? t('whole') : t('step', { number: group.stepIndex + 1 })
            }
            className="flex flex-col gap-3 rounded-large border border-[var(--borderColor-danger-muted)] bg-default p-4"
          >
            <div className="flex items-center gap-3">
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="text-body-small text-fg-muted">
                  {group.stepIndex === null
                    ? t('whole')
                    : t('step', { number: group.stepIndex + 1 })}
                </span>
                {step === undefined || group.stepIndex === null ? null : (
                  <span className="truncate text-body-medium">
                    <StepSentenceText step={sentenceStep(step, group.stepIndex)} />
                  </span>
                )}
              </div>
              {group.stepIndex === null ? null : (
                <Button size="small" onClick={() => onOpenStep(group.stepIndex ?? 0)}>
                  {t('openStep')}
                </Button>
              )}
            </div>
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {collapseRepeats(group.findings).map(({ finding, times, key }) => (
                <li key={key} className="flex flex-col gap-0.5 text-body-small">
                  <span className="text-fg-muted">
                    {t(`kinds.${checkKindOf(finding.code)}.title`)}
                    {finding.field === null ? null : (
                      <code className="ml-2 font-mono">{finding.field}</code>
                    )}
                  </span>
                  <span>
                    {finding.message}
                    {times > 1 ? (
                      <span className="ml-2 text-fg-muted tabular-nums">
                        {t('times', { times })}
                      </span>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </>
  )
}

function Passed({ script, variables }: { script: string; variables: string[] }): ReactNode {
  const t = useTranslations('playbooks.check')
  const copy = useTranslations('common.copy')
  const [scriptOpen, setScriptOpen] = useState(false)

  return (
    <>
      <Flash tone="success">{t('passed')}</Flash>
      <section className="flex flex-col gap-2 rounded-large border border-border-default bg-default p-4">
        <h3 className="m-0 text-body-medium text-weight-semibold">{t('variablesTitle')}</h3>
        {variables.length === 0 ? (
          <p className="m-0 text-body-small text-fg-muted">{t('noVariables')}</p>
        ) : (
          <>
            <p className="m-0 text-body-small text-fg-muted">{t('variablesHint')}</p>
            <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
              {variables.map((name) => (
                <li key={name}>
                  <code className="rounded-small bg-neutral-muted px-2 py-0.5 font-mono text-body-small">
                    {name}
                  </code>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
      <Button size="small" className="self-start" onClick={() => setScriptOpen((open) => !open)}>
        {scriptOpen ? t('hideScript') : t('showScript')}
      </Button>
      {scriptOpen ? (
        <CopyCorner value={script} label={copy('script')} tone="terminal">
          <pre
            className="m-0 max-h-[60vh] overflow-auto rounded-large border py-4 pr-12 pl-4 font-mono text-[13px] leading-relaxed"
            style={{
              backgroundColor: 'var(--terminal-bgColor)',
              borderColor: 'var(--terminal-borderColor)',
              color: 'var(--terminal-fgColor)',
            }}
          >
            {script}
          </pre>
        </CopyCorner>
      ) : null}
    </>
  )
}
