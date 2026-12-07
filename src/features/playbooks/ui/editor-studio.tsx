'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useEffect, useEffectEvent, useRef, useState } from 'react'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import { Flash } from '@/shared/ui/flash'
import { distinctFindings } from '../model/check-groups'
import { describeStep } from '../model/describe-step'
import type { StepIssueView } from '../model/playbook-error'
import { selectionAfter } from '../model/step-selection'
import type { Generation } from '../model/use-generation'
import type { usePlaybookDraft } from '../model/use-playbook-draft'
import type { CheckState } from '../model/use-playbook-editor'
import { CheckPanel } from './check-panel'
import { GeneratePanel } from './generate-panel'
import { StepDetail } from './step-detail'
import { StepOutline } from './step-outline'
import { StepPickerButton, StepPickerGrid } from './step-picker'

export type EditorTab = 'steps' | 'check'

export type EditorStudioProps = {
  mode: 'create' | 'edit'
  draft: ReturnType<typeof usePlaybookDraft>
  generation: Generation
  checkState: CheckState
  onCheck(): void
  issues: ReadonlyMap<string, StepIssueView>
  erroredStep: number | null
  tab: EditorTab
  onTab(tab: EditorTab): void
}

export function EditorStudio({
  mode,
  draft,
  generation,
  checkState,
  onCheck,
  issues,
  erroredStep,
  tab,
  onTab,
}: EditorStudioProps): ReactNode {
  const t = useTranslations('playbooks.editor')
  const steps = draft.state.steps
  const { dispatch } = draft
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const [pending, setPending] = useState<{ index: number; focus: boolean } | null>(null)
  const detailRef = useRef<HTMLDivElement>(null)
  const selectedIndex = selectionAfter(steps, selectedKey)
  const selected = selectedIndex === null ? null : (steps[selectedIndex] ?? null)
  const erroredIndices = new Set(
    [...issues.values()].flatMap((issue) =>
      issue.path.stepIndex === null ? [] : [issue.path.stepIndex],
    ),
  )
  const [focusRequest, setFocusRequest] = useState(0)
  const [announcement, setAnnouncement] = useState('')

  useEffect(() => {
    if (pending === null) return
    const index = Math.min(pending.index, steps.length - 1)
    setSelectedKey(steps[index]?.key ?? null)
    if (pending.focus) setFocusRequest((count) => count + 1)
    setPending(null)
  }, [pending, steps])

  const revealError = useEffectEvent((index: number) => {
    if (tab === 'check' && checkState.status === 'failed') {
      setPending({ index, focus: false })
      return
    }
    onTab('steps')
    setPending({ index, focus: true })
  })

  useEffect(() => {
    if (erroredStep !== null) revealError(erroredStep)
  }, [erroredStep])

  useEffect(() => {
    if (focusRequest === 0) return
    queueMicrotask(() =>
      detailRef.current
        ?.querySelector<HTMLElement>('input:not([type="radio"]), textarea, select')
        ?.focus(),
    )
  }, [focusRequest])

  const add = (action: Parameters<typeof dispatch>[0]): void => {
    dispatch(action)
    setPending({ index: steps.length, focus: true })
  }

  const move = (key: string, to: number): void => {
    if (to < 0 || to >= steps.length) return
    dispatch({ type: 'moveStep', key, to })
    setAnnouncement(t('moved', { position: to + 1, total: steps.length }))
  }

  const problems = checkState.status === 'failed' ? distinctFindings(checkState.findings).length : 0

  return (
    <div className="flex flex-col gap-5">
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
      <div role="tablist" aria-label={t('views')} className="flex gap-1">
        {(['steps', 'check'] as const).map((value) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            onClick={() => onTab(value)}
            className={cn(
              'inline-flex items-center gap-2 rounded-full px-3 py-1 text-body-small text-weight-medium transition-colors duration-[var(--duration-fast)]',
              tab === value
                ? 'bg-[var(--button-primary-bgColor-rest)] text-[var(--button-primary-fgColor)]'
                : 'text-fg-muted hover:bg-neutral-muted hover:text-fg-default',
            )}
          >
            {value === 'steps' ? t('stepsTab', { count: steps.length }) : t('checkTab')}
            {value === 'check' && problems > 0 ? (
              <span className="rounded-full bg-[var(--bgColor-danger-muted)] px-1.5 text-[11px] text-[var(--fgColor-danger)] tabular-nums">
                {problems}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {tab === 'check' ? (
        <CheckPanel
          state={checkState}
          steps={steps}
          onCheck={onCheck}
          onOpenStep={(index) => {
            onTab('steps')
            setPending({ index, focus: true })
          }}
        />
      ) : (
        <div className="grid grid-cols-[340px_minmax(0,1fr)] items-start gap-6">
          <aside className="sticky top-36 z-10 flex flex-col gap-4">
            <div className="flex flex-col gap-1 rounded-large border border-border-default bg-default p-2 shadow-[var(--shadow-resting-small)]">
              {steps.length === 0 ? (
                <p className="m-0 px-2 py-3 text-body-small text-fg-muted">{t('noSteps')}</p>
              ) : (
                <StepOutline
                  steps={steps}
                  selectedKey={selected?.key ?? null}
                  erroredIndices={erroredIndices}
                  onSelect={setSelectedKey}
                  onMove={move}
                />
              )}
              <div className="border-border-muted border-t pt-1">
                <StepPickerButton
                  onAdd={(module) => add({ type: 'addStep', module })}
                  onQuickAdd={(step) => add({ type: 'quickAdd', step })}
                />
              </div>
            </div>
            {mode === 'edit' || steps.length > 0 ? (
              <GeneratePanel generation={generation} revising={steps.length > 0} />
            ) : null}
          </aside>

          <div ref={detailRef} className="flex min-w-0 flex-col gap-4">
            {draft.lastRemoved === null ? null : (
              <Flash tone="info">
                <div className="flex flex-wrap items-center gap-3">
                  <span>{t('removed', { summary: describeStep(draft.lastRemoved.step) })}</span>
                  <Button
                    size="small"
                    onClick={() => {
                      const at = draft.lastRemoved?.index ?? 0
                      dispatch({ type: 'undoRemove' })
                      setPending({ index: at, focus: false })
                    }}
                  >
                    {t('undo')}
                  </Button>
                </div>
              </Flash>
            )}
            {selected === null || selectedIndex === null ? (
              <section className="flex flex-col gap-4 rounded-large border border-border-default border-dashed p-6">
                <div className="flex flex-col gap-1">
                  <h2 className="m-0 text-title-small">{t('firstStepTitle')}</h2>
                  <p className="m-0 text-body-small text-fg-muted">{t('firstStepHint')}</p>
                </div>
                <StepPickerGrid
                  onAdd={(module) => add({ type: 'addStep', module })}
                  onQuickAdd={(step) => add({ type: 'quickAdd', step })}
                />
              </section>
            ) : (
              <StepDetail
                key={selected.key}
                step={selected}
                index={selectedIndex}
                total={steps.length}
                issues={issues}
                dispatch={dispatch}
                onMove={move}
                onDuplicate={() => {
                  dispatch({ type: 'duplicateStep', key: selected.key })
                  setPending({ index: selectedIndex + 1, focus: false })
                }}
                onRemove={() => {
                  dispatch({ type: 'removeStep', key: selected.key })
                  setPending({ index: selectedIndex, focus: false })
                }}
              />
            )}
          </div>
        </div>
      )}
    </div>
  )
}
