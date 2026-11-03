'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { type MachineSummary, OnlineDot, useWorkspaceMachines } from '@/features/fleet'
import { allows, useWorkspaceRole } from '@/features/workspaces'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { Button } from '@/shared/ui/button'
import { ConfirmDialog } from '@/shared/ui/confirm-dialog'
import { Field } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { Segmented } from '@/shared/ui/segmented'
import type { Dispatched, DispatchTarget, JobKind } from '../api/jobs'
import { dispatchErrorKey, permissionFor } from '../model/job-view'
import { useDispatch } from '../model/use-jobs'

type TargetMode = 'labels' | 'machines'

export type JobActionsProps = {
  versionId: string
  workspaceId: string
  onDispatched?(dispatched: Dispatched): void
}

export function JobActions({ versionId, workspaceId, onDispatched }: JobActionsProps): ReactNode {
  const t = useTranslations('jobs.dispatch')
  const role = useWorkspaceRole(workspaceId)
  const [kind, setKind] = useState<JobKind | null>(null)
  const kinds = (['apply', 'check'] as const).filter((each) => allows(role, permissionFor(each)))

  if (kinds.length === 0) return null
  return (
    <>
      {kinds.map((each) => (
        <Button key={each} onClick={() => setKind(each)}>
          {t(`open.${each}`)}
        </Button>
      ))}
      {kind === null ? null : (
        <DispatchDialog
          kind={kind}
          versionId={versionId}
          workspaceId={workspaceId}
          onClose={() => setKind(null)}
          onDispatched={(dispatched) => {
            setKind(null)
            onDispatched?.(dispatched)
          }}
        />
      )}
    </>
  )
}

function DispatchDialog({
  kind,
  versionId,
  workspaceId,
  onClose,
  onDispatched,
}: {
  kind: JobKind
  versionId: string
  workspaceId: string
  onClose(): void
  onDispatched(dispatched: Dispatched): void
}): ReactNode {
  const t = useTranslations('jobs.dispatch')
  const root = useTranslations()
  const dispatch = useDispatch(versionId)
  const machines = useWorkspaceMachines(workspaceId)
  const [mode, setMode] = useState<TargetMode>('labels')
  const [selector, setSelector] = useState('')
  const [chosen, setChosen] = useState<string[]>([])
  const live = (machines.data?.items ?? []).filter((machine) => machine.revoked_at === null)
  const target: DispatchTarget =
    mode === 'labels' ? { selector: selector.trim() } : { machine_ids: chosen }

  const failure = dispatch.error
  const error =
    failure === null
      ? null
      : (() => {
          const key = dispatchErrorKey(failure.code)
          return key === null
            ? translateKey(root, errorCopyKey(failure, 'generic'))
            : `${translateKey(root, `jobs.${key}`)} ${failure.code === 'no_machines' ? failure.message : ''}`.trim()
        })()

  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      title={t(`title.${kind}`)}
      description={t(`body.${kind}`)}
      confirmLabel={t(`confirm.${kind}`)}
      cancelLabel={root('common.cancel')}
      tone="default"
      busy={dispatch.isPending}
      confirmDisabled={mode === 'machines' && chosen.length === 0}
      error={error}
      onConfirm={() =>
        dispatch.mutate({ kind, target }, { onSuccess: (dispatched) => onDispatched(dispatched) })
      }
    >
      <div className="flex flex-col gap-4">
        <Segmented<TargetMode>
          label={t('target')}
          value={mode}
          options={[
            { value: 'labels', label: t('byLabels') },
            { value: 'machines', label: t('byMachines') },
          ]}
          onChange={setMode}
        />
        {mode === 'labels' ? (
          <Field label={t('selector')} description={t('selectorHint')}>
            <Input
              value={selector}
              placeholder="role=web,env=prod"
              onChange={(event) => setSelector(event.target.value)}
            />
          </Field>
        ) : (
          <MachinePicker
            machines={live}
            chosen={chosen}
            onToggle={(id) =>
              setChosen((current) =>
                current.includes(id) ? current.filter((each) => each !== id) : [...current, id],
              )
            }
          />
        )}
        {kind === 'apply' ? (
          <p className="m-0 text-body-small text-fg-muted">{t('followingNote')}</p>
        ) : null}
      </div>
    </ConfirmDialog>
  )
}

function MachinePicker({
  machines,
  chosen,
  onToggle,
}: {
  machines: MachineSummary[]
  chosen: string[]
  onToggle(id: string): void
}): ReactNode {
  const t = useTranslations('jobs.dispatch')
  if (machines.length === 0) {
    return <p className="m-0 text-body-small text-fg-muted">{t('noMachines')}</p>
  }
  return (
    <fieldset className="m-0 flex max-h-56 flex-col gap-2 overflow-y-auto border-0 p-0">
      <legend className="sr-only">{t('byMachines')}</legend>
      {machines.map((machine) => (
        <label key={machine.id} className="flex cursor-pointer items-center gap-2 text-body-medium">
          <input
            type="checkbox"
            className="size-4 accent-[var(--fgColor-default)]"
            checked={chosen.includes(machine.id)}
            onChange={() => onToggle(machine.id)}
          />
          <OnlineDot online={machine.online} revoked={false} />
          <span className="truncate">{machine.name}</span>
        </label>
      ))}
    </fieldset>
  )
}
