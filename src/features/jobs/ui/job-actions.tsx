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
import type { Dispatched, VersionedKind } from '../api/jobs'
import { dispatchErrorKey, dispatchPlan, permissionFor, type TargetMode } from '../model/job-view'
import { useDispatch } from '../model/use-jobs'

const NAMES_SHOWN = 5

export type JobActionsProps = {
  versionId: string
  workspaceId: string
  onDispatched?(dispatched: Dispatched): void
}

export function JobActions({ versionId, workspaceId, onDispatched }: JobActionsProps): ReactNode {
  const t = useTranslations('jobs.dispatch')
  const role = useWorkspaceRole(workspaceId)
  const [kind, setKind] = useState<VersionedKind | null>(null)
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
  kind: VersionedKind
  versionId: string
  workspaceId: string
  onClose(): void
  onDispatched(dispatched: Dispatched): void
}): ReactNode {
  const t = useTranslations('jobs.dispatch')
  const root = useTranslations()
  const dispatch = useDispatch(versionId)
  const machines = useWorkspaceMachines(workspaceId)
  const [mode, setMode] = useState<TargetMode>('machines')
  const [selector, setSelector] = useState('')
  const [chosen, setChosen] = useState<string[]>([])
  const live = (machines.data?.items ?? []).filter((machine) => machine.revoked_at === null)
  const { target, matched } = dispatchPlan(mode, live, chosen, selector)
  const count = matched?.length ?? 0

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
      confirmLabel={t(`confirm.${kind}`, { count })}
      cancelLabel={root('common.cancel')}
      tone="default"
      busy={dispatch.isPending}
      confirmDisabled={count === 0}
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
            { value: 'machines', label: t('byMachines') },
            { value: 'labels', label: t('byLabels') },
            { value: 'all', label: t('allMachines') },
          ]}
          onChange={setMode}
        />
        {mode === 'machines' ? null : (
          <MatchLine mode={mode} selector={selector} matched={matched} />
        )}
        {mode === 'labels' ? (
          <Field label={t('selector')} description={t('selectorHint')}>
            <Input
              value={selector}
              placeholder="role=web,env=prod"
              onChange={(event) => setSelector(event.target.value)}
            />
          </Field>
        ) : mode === 'all' ? null : (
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

function MatchLine({
  mode,
  selector,
  matched,
}: {
  mode: TargetMode
  selector: string
  matched: { id: string; name: string }[] | null
}): ReactNode {
  const t = useTranslations('jobs.dispatch')
  if (matched === null) {
    return <p className="m-0 text-body-small text-fg-danger">{t('invalidSelector')}</p>
  }
  if (mode === 'labels' && selector.trim() === '') return null
  if (matched.length === 0) {
    return <p className="m-0 text-body-small text-fg-muted">{t('noMatch')}</p>
  }
  const names = matched.slice(0, NAMES_SHOWN).map((machine) => machine.name)
  return (
    <p aria-live="polite" className="m-0 text-body-small">
      {t('matches', {
        count: matched.length,
        names: names.join(', '),
        more: matched.length - names.length,
      })}
    </p>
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
