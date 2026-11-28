'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useId, useState } from 'react'
import { cn } from '@/shared/lib/cn'
import { CopyButton } from '@/shared/ui/copy-button'
import { IconSparkles } from '@/shared/ui/icon'
import { VisuallyHidden } from '@/shared/ui/visually-hidden'
import type { StepResponse } from '../api/types'
import type { FieldChange } from '../model/step-pairing'
import { stepSentence } from '../model/step-sentence'
import { ModuleMark } from './module-mark'

const HASH_PREFIX_LENGTH = 12

function Entry({
  label,
  value,
  monospace = false,
  copy,
}: {
  label: string
  value: ReactNode
  monospace?: boolean
  copy?: { value: string; label: string }
}): ReactNode {
  return (
    <div className="grid gap-0.5 sm:grid-cols-[160px_1fr] sm:gap-4">
      <dt className="text-body-small text-fg-muted">{label}</dt>
      <dd
        className={cn(
          'm-0 min-w-0 break-words text-body-medium',
          monospace && 'font-mono',
          copy !== undefined && 'flex items-start gap-2',
        )}
      >
        {copy === undefined ? (
          value
        ) : (
          <>
            <span className="min-w-0 flex-1">{value}</span>
            <CopyButton value={copy.value} label={copy.label} className="-my-1" />
          </>
        )}
      </dd>
    </div>
  )
}

function PayloadEntries({ payload }: { payload: StepResponse['payload'] }): ReactNode {
  const t = useTranslations('playbooks.fields')
  const copy = useTranslations('common.copy')

  switch (payload.module) {
    case 'package':
      return (
        <>
          <Entry label={t('name')} value={payload.name} />
          <Entry label={t('state')} value={payload.state} />
        </>
      )
    case 'directory':
      return (
        <>
          <Entry label={t('path')} value={payload.path} monospace />
          <Entry label={t('state')} value={payload.state} />
          {payload.mode === undefined ? null : <Entry label={t('mode')} value={payload.mode} />}
          {payload.owner === undefined ? null : <Entry label={t('owner')} value={payload.owner} />}
        </>
      )
    case 'command':
      return (
        <Entry
          label={t('program')}
          monospace
          value={payload.argv.map((argument) => (argument === '' ? '""' : argument)).join(' ')}
        />
      )
    case 'raw_shell':
      return (
        <Entry
          label={t('script')}
          copy={{ value: payload.script, label: copy('script') }}
          value={
            <pre className="m-0 overflow-x-auto whitespace-pre font-mono">{payload.script}</pre>
          }
        />
      )
    case 'file':
      return (
        <>
          <Entry label={t('path')} value={payload.path} monospace />
          <Entry label={t('state')} value={payload.state} />
          {payload.state === 'present' ? (
            <>
              <Entry
                label={t('content')}
                value={
                  <pre className="m-0 overflow-x-auto whitespace-pre font-mono">
                    {payload.content}
                  </pre>
                }
              />
              <Entry label={t('mode')} value={payload.mode} monospace />
            </>
          ) : null}
          {payload.owner === undefined ? null : <Entry label={t('owner')} value={payload.owner} />}
        </>
      )
    case 'line_in_file':
      return (
        <>
          <Entry label={t('path')} value={payload.path} monospace />
          <Entry label={t('line')} value={payload.line} monospace />
          <Entry label={t('state')} value={payload.state} />
        </>
      )
    case 'service':
      return (
        <>
          <Entry label={t('serviceName')} value={payload.name} monospace />
          {payload.state == null ? null : <Entry label={t('serviceState')} value={payload.state} />}
          {payload.enabled == null ? null : (
            <Entry
              label={t('serviceEnabled')}
              value={payload.enabled ? t('serviceEnable') : t('serviceDisable')}
            />
          )}
        </>
      )
    case 'user':
      return (
        <>
          <Entry label={t('userName')} value={payload.name} monospace />
          <Entry label={t('state')} value={payload.state} />
          {payload.system ? <Entry label={t('system')} value="✓" /> : null}
          {payload.shell == null ? null : (
            <Entry label={t('shell')} value={payload.shell} monospace />
          )}
          {payload.home == null ? null : <Entry label={t('home')} value={payload.home} monospace />}
          {payload.groups == null ? null : (
            <Entry label={t('groups')} value={payload.groups.join(', ')} monospace />
          )}
        </>
      )
    case 'download':
      return (
        <>
          <Entry
            label={t('url')}
            value={payload.url}
            monospace
            copy={{ value: payload.url, label: copy('url') }}
          />
          <Entry label={t('path')} value={payload.path} monospace />
          <Entry
            label={t('sha256')}
            value={payload.sha256}
            monospace
            copy={{ value: payload.sha256, label: copy('checksum') }}
          />
          <Entry label={t('mode')} value={payload.mode} monospace />
        </>
      )
    case 'sysctl':
      return <Entry label={t('key')} value={`${payload.key} = ${payload.value}`} monospace />
    case 'template':
      return (
        <>
          <Entry label={t('path')} value={payload.path} monospace />
          <Entry
            label={t('content')}
            value={
              <pre className="m-0 overflow-x-auto whitespace-pre font-mono">{payload.content}</pre>
            }
          />
          <Entry label={t('mode')} value={payload.mode} monospace />
        </>
      )
    case 'group':
      return (
        <>
          <Entry label={t('groupName')} value={payload.name} monospace />
          <Entry label={t('state')} value={payload.state} />
        </>
      )
    case 'assert':
      return (
        <>
          {payload.arch == null ? null : (
            <Entry label={t('arch')} value={payload.arch.join(', ')} monospace />
          )}
          {payload.commands == null ? null : (
            <Entry label={t('commands')} value={payload.commands.join(', ')} monospace />
          )}
          {payload.min_free_mb == null ? null : (
            <Entry label={t('minFreeMb')} value={`${payload.min_free_mb} (${payload.path})`} />
          )}
          {payload.min_memory_mb == null ? null : (
            <Entry label={t('minMemoryMb')} value={payload.min_memory_mb} />
          )}
        </>
      )
    case 'cron':
      return (
        <>
          <Entry label={t('cronName')} value={payload.name} monospace />
          <Entry label={t('schedule')} value={payload.schedule} monospace />
          <Entry
            label={t('cronCommand')}
            value={payload.command}
            monospace
            copy={{ value: payload.command, label: copy('command') }}
          />
          <Entry label={t('cronUser')} value={payload.user} monospace />
        </>
      )
  }
}

export type StepChangeTone = 'added' | 'removed' | 'changed'

type FieldLabel =
  | 'program'
  | 'script'
  | 'state'
  | 'path'
  | 'mode'
  | 'owner'
  | 'content'
  | 'line'
  | 'serviceEnabled'
  | 'system'
  | 'shell'
  | 'home'
  | 'groups'
  | 'url'
  | 'sha256'
  | 'key'
  | 'value'
  | 'arch'
  | 'commands'
  | 'minFreeMb'
  | 'minMemoryMb'
  | 'schedule'
  | 'cronCommand'
  | 'cronUser'
  | 'name'
  | 'serviceName'
  | 'userName'
  | 'groupName'
  | 'cronName'

const FIELD_LABELS: Record<string, FieldLabel> = {
  argv: 'program',
  script: 'script',
  state: 'state',
  path: 'path',
  mode: 'mode',
  owner: 'owner',
  content: 'content',
  line: 'line',
  enabled: 'serviceEnabled',
  system: 'system',
  shell: 'shell',
  home: 'home',
  groups: 'groups',
  url: 'url',
  sha256: 'sha256',
  key: 'key',
  value: 'value',
  arch: 'arch',
  commands: 'commands',
  min_free_mb: 'minFreeMb',
  min_memory_mb: 'minMemoryMb',
  schedule: 'schedule',
  command: 'cronCommand',
  user: 'cronUser',
}

const NAME_LABELS: Partial<Record<StepResponse['payload']['module'], FieldLabel>> = {
  package: 'name',
  service: 'serviceName',
  user: 'userName',
  group: 'groupName',
  cron: 'cronName',
}

export function StepSentenceText({ step }: { step: StepResponse }): ReactNode {
  const t = useTranslations('playbooks.sentence')
  const sentence = stepSentence(step)
  return t.rich(sentence.key, {
    ...sentence.values,
    code: (chunks) => <code className="font-mono text-[0.95em]">{chunks}</code>,
  })
}

function FieldChanges({
  module,
  fields,
}: {
  module: StepResponse['payload']['module']
  fields: readonly FieldChange[]
}): ReactNode {
  const t = useTranslations('playbooks')
  const label = (field: string): string => {
    if (field.startsWith('context.')) return `${t('versions.context')} · ${field.slice(8)}`
    const key = field === 'name' ? NAME_LABELS[module] : FIELD_LABELS[field]
    return key === undefined ? field : t(`fields.${key}`)
  }
  return (
    <dl className="m-0 flex flex-col gap-2 px-4 py-3">
      {fields.map((change) => (
        <div key={change.field} className="grid gap-0.5 sm:grid-cols-[160px_1fr] sm:gap-4">
          <dt className="text-body-small text-fg-muted">{label(change.field)}</dt>
          <dd className="m-0 flex min-w-0 flex-col gap-0.5 break-words font-mono text-body-small">
            <span className="whitespace-pre-wrap text-fg-danger">
              <VisuallyHidden>{t('versions.compare.before')}</VisuallyHidden>−{' '}
              {change.before ?? t('versions.compare.unset')}
            </span>
            <span className="whitespace-pre-wrap text-fg-success">
              <VisuallyHidden>{t('versions.compare.after')}</VisuallyHidden>+{' '}
              {change.after ?? t('versions.compare.unset')}
            </span>
          </dd>
        </div>
      ))}
    </dl>
  )
}

export type ReadOnlyStepProps = {
  step: StepResponse
  disclosure: 'expanded' | 'collapsible'
  change?: StepChangeTone | undefined
  fields?: readonly FieldChange[] | undefined
  explanation?: string | undefined
  landed?: boolean
}

const CHANGE_CLASSES: Record<StepChangeTone, string> = {
  added: 'border-[var(--borderColor-success-muted)] bg-success-muted',
  removed: 'border-[var(--borderColor-danger-muted)] bg-danger-muted',
  changed: 'border-[var(--borderColor-attention-muted)] bg-attention-muted',
}

const CHANGE_MARK: Record<StepChangeTone, { sign: string; className: string }> = {
  added: { sign: '+', className: 'text-fg-success' },
  removed: { sign: '−', className: 'text-fg-danger' },
  changed: { sign: '~', className: 'text-fg-attention' },
}

export function ReadOnlyStep({
  step,
  disclosure,
  change,
  fields,
  explanation,
  landed = false,
}: ReadOnlyStepProps): ReactNode {
  const t = useTranslations('playbooks')
  const context = Object.entries(step.context)
  const [expanded, setExpanded] = useState(false)
  const bodyId = useId()
  const open = disclosure === 'expanded' || expanded

  const heading = (
    <>
      {change === undefined ? null : (
        <span
          aria-hidden="true"
          className={cn('w-3 shrink-0 font-mono text-title-small', CHANGE_MARK[change].className)}
        >
          {CHANGE_MARK[change].sign}
        </span>
      )}
      <ModuleMark module={step.payload.module} />
      <span className="flex min-w-0 flex-col">
        <span className="text-body-small text-fg-subtle tabular-nums">
          {step.index + 1} · {t(`modules.${step.payload.module}`)}
        </span>
      </span>
    </>
  )

  return (
    <li
      data-landed={landed ? 'true' : undefined}
      className={cn(
        'group overflow-hidden rounded-large border shadow-[var(--shadow-resting-small)]',
        change === undefined ? 'border-border-default bg-default' : CHANGE_CLASSES[change],
        landed && 'step-land',
      )}
    >
      <div
        className={cn(
          'flex items-center gap-3 px-4 py-3',
          (open || explanation !== undefined || (fields !== undefined && fields.length > 0)) &&
            'border-border-muted border-b',
        )}
      >
        {disclosure === 'collapsible' ? (
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={bodyId}
            onClick={() => setExpanded((previous) => !previous)}
            className="-mx-2 -my-1.5 flex min-w-0 flex-1 items-center gap-3 rounded-medium px-2 py-1.5 text-left transition-colors duration-[var(--duration-fast)] hover:bg-hover"
          >
            {heading}
            <span className="min-w-0 truncate text-body-medium text-fg-default">
              <StepSentenceText step={step} />
            </span>
          </button>
        ) : (
          <>
            {heading}
            <span className="min-w-0 flex-1 break-words text-body-medium text-fg-default">
              <StepSentenceText step={step} />
            </span>
          </>
        )}
        <span
          className="ml-auto hidden shrink-0 font-mono text-body-small text-fg-subtle opacity-0 transition-opacity duration-[var(--duration-fast)] group-focus-within:opacity-100 group-hover:opacity-100 sm:inline"
          title={step.hash_id}
        >
          <VisuallyHidden>{t('versions.hashId')}</VisuallyHidden>
          {step.hash_id.slice(0, HASH_PREFIX_LENGTH)}
        </span>
      </div>
      {fields === undefined || fields.length === 0 ? null : (
        <div className={cn((open || explanation !== undefined) && 'border-border-muted border-b')}>
          <FieldChanges module={step.payload.module} fields={fields} />
        </div>
      )}
      {explanation === undefined ? null : (
        <p
          className={cn(
            'm-0 flex items-start gap-2 px-4 py-2.5 text-body-small text-fg-muted',
            open && 'border-border-muted border-b',
          )}
        >
          <span aria-hidden="true" className="mt-0.5 shrink-0 text-fg-accent">
            <IconSparkles />
          </span>
          <span>
            <VisuallyHidden>{t('explain.stepLabel')}</VisuallyHidden>
            {explanation}
          </span>
        </p>
      )}
      {open ? (
        <dl id={bodyId} className="m-0 flex flex-col gap-3 bg-muted px-4 py-4">
          <PayloadEntries payload={step.payload} />
          {context.length === 0 ? null : (
            <Entry
              label={t('versions.context')}
              monospace
              value={context.map(([key, value]) => `${key}=${JSON.stringify(value)}`).join('  ')}
            />
          )}
        </dl>
      ) : null}
    </li>
  )
}
