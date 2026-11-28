'use client'

import { useLocale, useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { useMachinesByIds } from '@/features/fleet'
import { isLive, jobBadge, type StepStatus, stepSummary } from '@/features/jobs'
import { VersionChanges } from '@/features/playbooks'
import { allows, useWorkspaceRole } from '@/features/workspaces'
import { routes } from '@/shared/config/routes'
import { useCapabilitySources } from '@/shared/i18n/capability-sources'
import { notFound } from '@/shared/i18n/navigation'
import { translateKey } from '@/shared/i18n/translate-key'
import { cn } from '@/shared/lib/cn'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { formatRelative } from '@/shared/lib/format/date'
import { ApiError } from '@/shared/lib/http/api-error'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { ConfirmDialog } from '@/shared/ui/confirm-dialog'
import { CopyText } from '@/shared/ui/copy-block'
import { Field } from '@/shared/ui/field'
import { Flash } from '@/shared/ui/flash'
import { IconAlert, IconChevronLeft, IconSparkles } from '@/shared/ui/icon'
import { Input } from '@/shared/ui/input'
import { Link } from '@/shared/ui/link'
import { Skeleton } from '@/shared/ui/skeleton'
import { Textarea } from '@/shared/ui/textarea'
import type { ChangeRequestDetail, RequestJob } from '../api/change-requests'
import {
  canDecide,
  changesOf,
  type Labelled,
  phraseMatches,
  rolloutReason,
  skipReason,
} from '../model/request-view'
import { useChangeRequest, useDecision, useVersionWait } from '../model/use-change-requests'
import { RequestStateBadge, RolloutStateBadge } from './state-badges'

const SECTION =
  'flex flex-col gap-3 rounded-large border border-border-default bg-default p-5 shadow-[var(--shadow-resting-medium)]'

const MAX_NOTE = 500

const PROVENANCE_MACHINES = 5

function useLabel(): (label: Labelled) => string {
  const root = useTranslations()
  return (label) => ('key' in label ? translateKey(root, label.key) : label.text)
}

export function Rationale({ text }: { text: string }): ReactNode {
  const t = useTranslations('changeRequests.detail')
  return (
    <section className={SECTION}>
      <h2 className="m-0 text-title-small">{t('rationale')}</h2>
      <p className="m-0 text-body-small text-fg-muted">{t('writtenByAgent')}</p>
      <p className="m-0 whitespace-pre-wrap break-words text-body-medium">{text}</p>
    </section>
  )
}

export function Changes({ detail }: { detail: ChangeRequestDetail }): ReactNode {
  const t = useTranslations('changeRequests.detail')
  const diff = changesOf(detail)
  return (
    <section className="flex flex-col gap-3">
      <h2 className="m-0 text-title-small">{t('changes')}</h2>
      {detail.baseSteps === null && detail.kind === 'change' ? (
        <Flash tone="warning">{t('baseGone')}</Flash>
      ) : null}
      <VersionChanges diff={diff} open />
    </section>
  )
}

export function Machines({ detail }: { detail: ChangeRequestDetail }): ReactNode {
  const t = useTranslations('changeRequests.detail')
  const copy = useTranslations('common.copy')
  const ids = detail.rollout?.machine_ids ?? []
  const names = useMachinesByIds(detail.workspace_id, ids)

  return (
    <section className={SECTION}>
      <h2 className="m-0 text-title-small">{t('where')}</h2>
      {detail.rollout === null ? (
        <p className="m-0 text-body-medium text-fg-muted">{t('publishOnly')}</p>
      ) : (
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
          {ids.map((id) => {
            const name = names.data?.found.get(id)?.name
            return (
              <li key={id}>
                {name === undefined ? (
                  <span className="text-body-small text-fg-muted">
                    <CopyText value={id} label={copy('machineId')} />
                    {names.data === undefined ? null : ` · ${t('notEnrolled')}`}
                  </span>
                ) : (
                  <Link href={routes.fleetMachine(id)} className="text-body-small">
                    {name}
                  </Link>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

export function Decision({ detail }: { detail: ChangeRequestDetail }): ReactNode {
  const t = useTranslations('changeRequests.decision')
  const root = useTranslations()
  const decide = useDecision(detail.id, detail.workspace_id)
  const [note, setNote] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [typed, setTyped] = useState('')
  const [expectedByServer, setExpectedByServer] = useState<string | null>(null)
  const error = ApiError.is(decide.error) ? decide.error : null
  const refusedPhrase = error?.code === 'confirmation_required'
  const stale = error?.code === 'change_request_stale'
  const machines = detail.rollout?.machine_ids.length ?? 0
  const creates = detail.kind === 'create'
  const phrase = expectedByServer ?? detail.confirm_phrase
  const approving = decide.isPending && decide.variables?.decision === 'approve'

  const open = (): void => {
    setTyped('')
    setConfirming(true)
  }
  const approve = (): void => {
    decide.mutate(
      { decision: 'approve', reason: note, confirm: phrase === null ? null : typed.trim() },
      {
        onSuccess: () => setConfirming(false),
        onError: (cause) => {
          const expected =
            ApiError.is(cause) && cause.code === 'confirmation_required'
              ? cause.details?.expected
              : undefined
          if (expected === undefined) {
            setConfirming(false)
            return
          }
          setExpectedByServer(expected)
        },
      },
    )
  }

  return (
    <section className={SECTION}>
      <h2 className="m-0 text-title-small">{t('title')}</h2>
      {detail.confirm_phrase === null ? null : (
        <Flash tone="warning">
          <div className="flex flex-col gap-1">
            <span>{t('highImpact')}</span>
            <span>{t('phraseAhead', { phrase: detail.confirm_phrase })}</span>
          </div>
        </Flash>
      )}
      <Field label={t('note')} description={t('noteHint')}>
        <Textarea
          value={note}
          minRows={2}
          maxLength={MAX_NOTE}
          onChange={(event) => setNote(event.target.value)}
        />
      </Field>
      {error === null || refusedPhrase ? null : stale ? (
        <Flash tone="warning">{t('stale')}</Flash>
      ) : error.code === 'change_request_decided' ? (
        <Flash tone="info">{t('decided')}</Flash>
      ) : (
        <Flash tone="danger">
          {['gate_failed', 'policy_violation', 'version_unchanged', 'invalid_title'].includes(
            error.code,
          )
            ? error.message
            : translateKey(root, errorCopyKey(error, 'generic'))}
        </Flash>
      )}
      <div className="flex flex-wrap gap-2">
        {stale ? null : (
          <Button variant="primary" loading={approving} onClick={open}>
            {t(creates ? 'approveCreate' : 'approve')}
          </Button>
        )}
        <Button
          variant="danger"
          loading={decide.isPending && decide.variables?.decision === 'reject'}
          onClick={() => decide.mutate({ decision: 'reject', reason: note })}
        >
          {t('reject')}
        </Button>
      </div>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        tone="default"
        title={t(creates ? 'confirmCreateTitle' : 'confirmTitle', {
          title: detail.playbook_title,
        })}
        description={
          machines === 0
            ? t(creates ? 'confirmCreate' : 'confirmPublish')
            : t(creates ? 'confirmCreateRollout' : 'confirmRollout', {
                count: machines,
                operator: detail.operator.name,
              })
        }
        confirmLabel={t(creates ? 'approveCreate' : 'approve')}
        cancelLabel={root('common.cancel')}
        busy={approving}
        confirmDisabled={phrase !== null && !phraseMatches(typed, phrase)}
        error={refusedPhrase ? t('phraseMismatch') : undefined}
        onConfirm={approve}
      >
        {phrase === null ? null : (
          <div className="flex flex-col gap-3">
            <p className="m-0 text-body-medium">{t('highImpact')}</p>
            <Field label={t('typePhrase', { phrase })}>
              <Input
                value={typed}
                autoComplete="off"
                spellCheck={false}
                onChange={(event) => setTyped(event.target.value)}
              />
            </Field>
          </div>
        )}
      </ConfirmDialog>
    </section>
  )
}

export function ProvenanceBanner({ detail }: { detail: ChangeRequestDetail }): ReactNode {
  const t = useTranslations('changeRequests.provenance')
  const sourcesOf = useCapabilitySources()
  const provenance = detail.provenance
  if (provenance === null) return null
  const shown = provenance.machines.slice(0, PROVENANCE_MACHINES)
  const more = provenance.machines.length - shown.length + provenance.more_machines
  const fromMachines = shown.length > 0 || more > 0
  return (
    <section
      aria-label={t('label')}
      className={cn(
        'flex gap-3 rounded-large border px-4 py-3 text-body-medium',
        fromMachines
          ? 'border-[var(--borderColor-attention-muted)] bg-attention-muted'
          : 'border-border-default bg-muted',
      )}
    >
      <span
        aria-hidden="true"
        className={cn('mt-0.5 shrink-0', fromMachines ? 'text-fg-attention' : 'text-fg-muted')}
      >
        {fromMachines ? <IconAlert /> : <IconSparkles />}
      </span>
      <div className="flex min-w-0 flex-col gap-1">
        <p className="m-0">
          {provenance.capabilities.length === 0
            ? t('readNothing')
            : t('read', { sources: sourcesOf(provenance.capabilities) })}
        </p>
        {fromMachines ? (
          <>
            <p className="m-0 break-words">
              {t('machines')}{' '}
              {shown.map((machine, index) => (
                <span key={machine.id}>
                  {index === 0 ? '' : ', '}
                  <Link href={routes.fleetMachine(machine.id)}>{machine.name}</Link>
                </span>
              ))}
              {more > 0 ? ` ${t('more', { count: more })}` : ''}
            </p>
            <p className="m-0 text-body-small text-fg-muted">{t('lowerTrust')}</p>
          </>
        ) : null}
      </div>
    </section>
  )
}

export function Outcome({ detail }: { detail: ChangeRequestDetail }): ReactNode {
  const t = useTranslations('changeRequests.detail')
  const locale = useLocale()
  if (detail.state === 'pending') return null
  return (
    <section className={SECTION}>
      <h2 className="m-0 text-title-small">{t('outcome')}</h2>
      {detail.state === 'superseded' && detail.superseded_by !== null ? (
        <p className="m-0 text-body-medium">
          {t('supersededBy')}{' '}
          <Link href={routes.request(detail.superseded_by)}>{t('newerRequest')}</Link>
        </p>
      ) : null}
      {detail.state === 'withdrawn' ? (
        <p className="m-0 text-body-medium">{t('withdrawn')}</p>
      ) : null}
      {detail.decided_at === null ? null : (
        <p className="m-0 text-body-medium">
          {t(detail.state === 'approved' ? 'approvedBy' : 'rejectedBy', {
            name: detail.decided_by?.username ?? t('someone'),
            time: formatRelative(detail.decided_at, locale),
          })}
        </p>
      )}
      {detail.reason === null ? null : (
        <p className="m-0 whitespace-pre-wrap text-body-medium text-fg-muted">{detail.reason}</p>
      )}
      {detail.version_id === null || detail.playbook_id === null ? null : (
        <Link
          href={routes.playbookVersion(detail.playbook_id, detail.version_id)}
          className="w-fit"
        >
          {t('openVersion')}
        </Link>
      )}
    </section>
  )
}

export function RequestJobs({ jobs }: { jobs: readonly RequestJob[] }): ReactNode {
  const root = useTranslations()
  return (
    <ul className="m-0 flex list-none flex-col divide-y divide-[var(--borderColor-muted)] rounded-medium border border-border-default p-0">
      {jobs.map((job) => {
        const badge = jobBadge(job)
        const steps = (job.steps ?? []) as { status: StepStatus }[]
        const summary = stepSummary(steps)
        return (
          <li key={job.job_id} className="flex flex-wrap items-center gap-3 px-4 py-2.5">
            <Badge tone={badge.tone}>{translateKey(root, `jobs.${badge.key}`)}</Badge>
            <Link
              href={routes.fleetMachine(job.machine_id, { tab: 'jobs' })}
              className="text-body-small"
            >
              {job.machine_name}
            </Link>
            {job.steps === null ? null : (
              <span className="text-body-small text-fg-muted">
                {summary.length === 0
                  ? translateKey(root, 'jobs.list.unchanged')
                  : summary
                      .map((part) =>
                        translateKey(root, `jobs.list.parts.${part.key}`, {
                          count: String(part.count),
                        }),
                      )
                      .join(' · ')}
              </span>
            )}
            {job.error === null ? null : (
              <span className="text-body-small text-fg-danger">{job.error}</span>
            )}
          </li>
        )
      })}
    </ul>
  )
}

function Rollout({
  detail,
  awaiting,
}: {
  detail: ChangeRequestDetail
  awaiting: { awaitingApproval: boolean; versionNumber: number } | undefined
}): ReactNode {
  const t = useTranslations('changeRequests.detail')
  const label = useLabel()
  const names = useMachinesByIds(
    detail.workspace_id,
    detail.rollout?.skipped.map((item) => item.machine_id) ?? [],
  )
  if (detail.rollout === null || detail.rollout_state === 'none') return null

  return (
    <section className={SECTION}>
      <div className="flex items-center gap-2">
        <h2 className="m-0 text-title-small">{t('rolloutTitle')}</h2>
        <RolloutStateBadge state={detail.rollout_state} />
      </div>
      {detail.rollout_state === 'waiting' ? (
        <p className="m-0 text-body-medium text-fg-muted">
          {awaiting?.awaitingApproval === true
            ? t('waitingSecondAdmin', { number: awaiting.versionNumber })
            : t('waitingWorker')}
        </p>
      ) : null}
      {detail.rollout_reason === null ? null : (
        <p className="m-0 text-body-medium">{label(rolloutReason(detail.rollout_reason))}</p>
      )}
      {detail.rollout.skipped.length === 0 ? null : (
        <div className="flex flex-col gap-1">
          <span className="text-body-small text-weight-medium">{t('skipped')}</span>
          <ul className="m-0 flex list-none flex-col gap-0.5 p-0 text-body-small text-fg-muted">
            {detail.rollout.skipped.map((item) => (
              <li key={item.machine_id}>
                {names.data?.found.get(item.machine_id)?.name ?? item.machine_id} ·{' '}
                {label(skipReason(item.reason))}
              </li>
            ))}
          </ul>
        </div>
      )}
      {detail.jobs.length === 0 ? null : <RequestJobs jobs={detail.jobs} />}
    </section>
  )
}

export function RequestDetail({ id }: { id: string }): ReactNode {
  const t = useTranslations('changeRequests.detail')
  const root = useTranslations()
  const locale = useLocale()
  const [awaitingSecond, setAwaitingSecond] = useState(false)
  const request = useChangeRequest(id, awaitingSecond)
  const wait = useVersionWait(request.data)
  const awaitingNow = wait.data?.awaitingApproval === true
  if (awaitingNow !== awaitingSecond) setAwaitingSecond(awaitingNow)
  const role = useWorkspaceRole(request.data?.workspace_id)
  const manages = role !== null && allows(role, 'manage')

  const back = (
    <Link href={routes.requests()} className="inline-flex items-center gap-1 text-body-medium">
      <IconChevronLeft />
      {t('back')}
    </Link>
  )

  if (request.data === undefined) {
    const error = ApiError.is(request.error) ? request.error : null
    if (error?.status === 404) notFound()
    if (request.error !== null) {
      return (
        <div className="mx-auto flex w-full max-w-[var(--container-md)] flex-col gap-4 px-4 py-8 md:px-6">
          {back}
          <Flash tone="danger">
            <div className="flex flex-col items-start gap-3">
              <span>
                {error === null
                  ? root('errors.unknown')
                  : translateKey(root, errorCopyKey(error, 'generic'))}
              </span>
              <Button onClick={() => void request.refetch()}>{root('errors.tryAgain')}</Button>
            </div>
          </Flash>
        </div>
      )
    }
    return (
      <div className="mx-auto flex w-full max-w-[var(--container-md)] flex-col gap-4 px-4 py-8 md:px-6">
        <Skeleton height={32} width={240} radius="medium" />
        <Skeleton height={200} radius="medium" />
      </div>
    )
  }

  const detail = request.data

  return (
    <div className="mx-auto flex w-full max-w-[var(--container-md)] flex-col gap-6 px-4 py-8 md:px-6 md:py-10">
      {back}
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="m-0 text-title-page">
            {detail.playbook_id === null ? (
              detail.playbook_title
            ) : (
              <Link href={routes.playbook(detail.playbook_id)} variant="plain">
                {detail.playbook_title}
              </Link>
            )}
          </h1>
          {detail.kind === 'create' ? (
            <Badge tone="accent">{root('changeRequests.list.newPlaybook')}</Badge>
          ) : null}
          <RequestStateBadge state={detail.state} />
        </div>
        <p className="m-0 text-body-medium text-fg-muted">
          {t('opened', { time: formatRelative(detail.created_at, locale) })}{' '}
          {manages ? (
            <Link href={routes.operator(detail.workspace_id, detail.operator.id)}>
              {detail.operator.name}
            </Link>
          ) : (
            detail.operator.name
          )}
          {detail.restored_from_version_id === null ? null : ` · ${t('rollback')}`}
        </p>
      </header>
      <ProvenanceBanner detail={detail} />
      <Rationale text={detail.rationale} />
      <Changes detail={detail} />
      <Machines detail={detail} />
      {canDecide(manages, detail) ? (
        <Decision detail={detail} />
      ) : detail.state === 'pending' ? (
        <Flash tone="info">{t('waitingAdmin')}</Flash>
      ) : null}
      <Outcome detail={detail} />
      <Rollout detail={detail} awaiting={wait.data} />
      {isLive(detail.jobs) ? <span className="sr-only">{t('live')}</span> : null}
    </div>
  )
}
