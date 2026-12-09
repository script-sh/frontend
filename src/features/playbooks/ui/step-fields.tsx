'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { translateKey } from '@/shared/i18n/translate-key'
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

export type StepFieldsProps = {
  step: StepDraft
  index: number
  issues: ReadonlyMap<string, StepIssueView>
  dispatch(action: EditorAction): void
}

export function StepFields({ step, index, issues, dispatch }: StepFieldsProps): ReactNode {
  const t = useTranslations()

  const errorFor = (field: string, argvIndex?: number): string | undefined => {
    const issue = issues.get(stepIssueKey(index, field, argvIndex ?? null))
    if (issue === undefined) return undefined
    if (issue.messageKey !== null) return translateKey(t, issue.messageKey)
    return issue.message ?? undefined
  }

  const onPatch = (patch: Partial<StepPayloadDraft>): void =>
    dispatch({ type: 'patchPayload', key: step.key, patch })

  return (
    <>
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
    </>
  )
}
