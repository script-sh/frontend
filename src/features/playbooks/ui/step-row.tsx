'use client'

import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { translateKey } from '@/shared/i18n/translate-key'
import { cn } from '@/shared/lib/cn'
import { useReducedMotion } from '@/shared/lib/use-reduced-motion'
import { IconGrip } from '@/shared/ui/icon'
import { describeStep, truncateSummary } from '../model/describe-step'
import { type StepIssueView, stepIssueKey } from '../model/playbook-error'
import type { StepDraft, StepPayloadDraft } from '../model/step-draft'
import type { EditorAction } from '../model/use-playbook-draft'
import { AssertFields } from './fields/assert-fields'
import { CommandFields } from './fields/command-fields'
import { CronFields } from './fields/cron-fields'
import { DirectoryFields } from './fields/directory-fields'
import { DownloadFields } from './fields/download-fields'
import { FileFields } from './fields/file-fields'
import { GroupFields } from './fields/group-fields'
import { LineInFileFields } from './fields/line-in-file-fields'
import { PackageFields } from './fields/package-fields'
import { RawShellFields } from './fields/raw-shell-fields'
import { ServiceFields } from './fields/service-fields'
import { SysctlFields } from './fields/sysctl-fields'
import { TemplateFields } from './fields/template-fields'
import { UserFields } from './fields/user-fields'
import { ModuleMark } from './module-mark'
import { StepActions } from './step-actions'

export function stepDomId(index: number): string {
  return `playbook-step-${index}`
}

export type StepRowProps = {
  step: StepDraft
  index: number
  total: number
  issues: ReadonlyMap<string, StepIssueView>
  dispatch(action: EditorAction): void
  onMove(key: string, to: number): void
}

export function StepRow({ step, index, total, issues, dispatch, onMove }: StepRowProps): ReactNode {
  const t = useTranslations()
  const editor = useTranslations('playbooks.editor')
  const modules = useTranslations('playbooks.modules')
  const reducedMotion = useReducedMotion()
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: step.key })

  const errorFor = (field: string, argvIndex?: number): string | undefined => {
    const issue = issues.get(stepIssueKey(index, field, argvIndex ?? null))
    if (issue === undefined) return undefined
    if (issue.messageKey !== null) return translateKey(t, issue.messageKey)
    return issue.message ?? undefined
  }

  const hasError = [...issues.values()].some((issue) => issue.path.stepIndex === index)
  const summary = describeStep(step)
  const onPatch = (patch: Partial<StepPayloadDraft>): void =>
    dispatch({ type: 'patchPayload', key: step.key, patch })

  return (
    <li
      id={stepDomId(index)}
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition: reducedMotion ? undefined : transition,
      }}
      className={cn(
        'overflow-hidden rounded-large border bg-default shadow-[var(--shadow-resting-small)]',
        hasError ? 'border-[var(--borderColor-danger-emphasis)]' : 'border-border-default',
        isDragging ? 'relative z-10 shadow-[var(--shadow-floating-small)]' : null,
      )}
    >
      <div className="flex items-center gap-3 border-border-muted border-b bg-muted px-3 py-2.5">
        <button
          type="button"
          ref={setActivatorNodeRef}
          aria-label={editor('dragHandle')}
          className="cursor-grab rounded-small p-1 text-fg-subtle transition-colors hover:bg-hover hover:text-fg-default active:cursor-grabbing"
          {...attributes}
          {...listeners}
        >
          <IconGrip />
        </button>
        <ModuleMark module={step.payload.module} />
        <span className="flex min-w-0 flex-col">
          <span className="text-body-small text-fg-subtle tabular-nums">
            {index + 1} · {modules(step.payload.module)}
          </span>
          <span className="truncate font-mono text-body-small text-fg-default" title={summary}>
            {truncateSummary(summary)}
          </span>
        </span>
        <div className="ml-auto">
          <StepActions
            position={index + 1}
            total={total}
            onDuplicate={() => dispatch({ type: 'duplicateStep', key: step.key })}
            onRemove={() => dispatch({ type: 'removeStep', key: step.key })}
            onMoveUp={() => onMove(step.key, index - 1)}
            onMoveDown={() => onMove(step.key, index + 1)}
          />
        </div>
      </div>
      <div className="px-4 pt-4 pb-1">
        {step.payload.module === 'package' ? (
          <PackageFields payload={step.payload} errorFor={errorFor} onPatch={onPatch} />
        ) : null}
        {step.payload.module === 'directory' ? (
          <DirectoryFields payload={step.payload} errorFor={errorFor} onPatch={onPatch} />
        ) : null}
        {step.payload.module === 'file' ? (
          <FileFields payload={step.payload} errorFor={errorFor} onPatch={onPatch} />
        ) : null}
        {step.payload.module === 'line_in_file' ? (
          <LineInFileFields payload={step.payload} errorFor={errorFor} onPatch={onPatch} />
        ) : null}
        {step.payload.module === 'service' ? (
          <ServiceFields payload={step.payload} errorFor={errorFor} onPatch={onPatch} />
        ) : null}
        {step.payload.module === 'user' ? (
          <UserFields payload={step.payload} errorFor={errorFor} onPatch={onPatch} />
        ) : null}
        {step.payload.module === 'download' ? (
          <DownloadFields payload={step.payload} errorFor={errorFor} onPatch={onPatch} />
        ) : null}
        {step.payload.module === 'sysctl' ? (
          <SysctlFields payload={step.payload} errorFor={errorFor} onPatch={onPatch} />
        ) : null}
        {step.payload.module === 'template' ? (
          <TemplateFields payload={step.payload} errorFor={errorFor} onPatch={onPatch} />
        ) : null}
        {step.payload.module === 'group' ? (
          <GroupFields payload={step.payload} errorFor={errorFor} onPatch={onPatch} />
        ) : null}
        {step.payload.module === 'assert' ? (
          <AssertFields payload={step.payload} errorFor={errorFor} onPatch={onPatch} />
        ) : null}
        {step.payload.module === 'cron' ? (
          <CronFields payload={step.payload} errorFor={errorFor} onPatch={onPatch} />
        ) : null}
        {step.payload.module === 'raw_shell' ? (
          <RawShellFields payload={step.payload} errorFor={errorFor} onPatch={onPatch} />
        ) : null}
        {step.payload.module === 'command' ? (
          <CommandFields
            payload={step.payload}
            errorFor={errorFor}
            onArgvValue={(argvKey, value) =>
              dispatch({ type: 'setArgvValue', key: step.key, argvKey, value })
            }
            onAddArgv={() => dispatch({ type: 'addArgv', key: step.key })}
            onRemoveArgv={(argvKey) => dispatch({ type: 'removeArgv', key: step.key, argvKey })}
          />
        ) : null}
      </div>
    </li>
  )
}
