'use client'

import { useLocale, useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { allows, useWorkspaceRole } from '@/features/workspaces'
import { routes } from '@/shared/config/routes'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { formatAbsolute, formatRelative } from '@/shared/lib/format/date'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { CopyCorner } from '@/shared/ui/copy-block'
import { Link } from '@/shared/ui/link'
import { Panel, PanelHeader } from '@/shared/ui/panel'
import type { Job } from '../api/jobs'
import {
  jobBadge,
  jobErrorKey,
  permissionFor,
  requesterOf,
  stepSummary,
  stepTone,
} from '../model/job-view'
import { type JobSource, useCancelJob, useJobLog, useJobs } from '../model/use-jobs'

export type JobListProps = {
  source: JobSource
  workspaceId: string
  title: ReactNode
  description?: string | undefined
  limit?: number | undefined
  actions?: ReactNode
  show: 'machine' | 'version'
}

export function JobList({
  source,
  workspaceId,
  title,
  description,
  limit = 50,
  actions,
  show,
}: JobListProps): ReactNode {
  const t = useTranslations('jobs.list')
  const query = useJobs(source, limit)
  const jobs = query.data?.items

  return (
    <Panel as="section" className="overflow-hidden">
      <PanelHeader title={title} description={description} actions={actions} />
      {jobs === undefined ? null : jobs.length === 0 ? (
        <p className="m-0 px-5 py-4 text-body-small text-fg-muted">{t('empty')}</p>
      ) : (
        <ul className="m-0 flex list-none flex-col p-0">
          {jobs.map((job) => (
            <JobRow key={job.id} job={job} workspaceId={workspaceId} show={show} />
          ))}
        </ul>
      )}
    </Panel>
  )
}

function JobRow({
  job,
  workspaceId,
  show,
}: {
  job: Job
  workspaceId: string
  show: 'machine' | 'version'
}): ReactNode {
  const t = useTranslations('jobs')
  const root = useTranslations()
  const locale = useLocale()
  const [open, setOpen] = useState(false)
  const badge = jobBadge(job)
  const summary = job.steps === null ? null : stepSummary(job.steps)
  const at = job.finished_at ?? job.started_at ?? job.created_at

  return (
    <li className="border-border-muted border-t first:border-t-0">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3">
        <Badge tone={badge.tone}>{translateKey(root, `jobs.${badge.key}`)}</Badge>
        <span className="text-body-small text-weight-medium">{t(`kind.${job.kind}`)}</span>
        {show === 'machine' ? (
          <Link href={routes.fleetMachine(job.machine.id)} className="text-body-small">
            {job.machine.name}
          </Link>
        ) : job.playbook_id !== null && job.version_id !== null && job.version_number !== null ? (
          <Link
            href={routes.playbookVersion(job.playbook_id, job.version_id)}
            className="text-body-small"
          >
            {t('list.version', { number: job.version_number })}
          </Link>
        ) : null}
        {job.kind === 'inspect' && typeof job.params?.inspection === 'string' ? (
          <span className="text-body-small text-fg-muted">{job.params.inspection}</span>
        ) : null}
        {job.steps === null || summary === null ? null : (
          <span className="text-body-small text-fg-muted">
            {[
              t('list.steps', { count: job.steps.length }),
              ...(summary.length === 0
                ? [t('list.unchanged')]
                : summary.map((part) =>
                    translateKey(root, `jobs.list.parts.${part.key}`, {
                      count: String(part.count),
                    }),
                  )),
            ].join(' · ')}
          </span>
        )}
        <time
          dateTime={at}
          title={formatAbsolute(at, locale)}
          className="ml-auto text-body-small text-fg-subtle"
        >
          {formatRelative(at, locale)}
        </time>
        <Button size="small" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
          {t(open ? 'list.hide' : 'list.details')}
        </Button>
      </div>
      {open ? <JobDetails job={job} workspaceId={workspaceId} /> : null}
    </li>
  )
}

function JobDetails({ job, workspaceId }: { job: Job; workspaceId: string }): ReactNode {
  const t = useTranslations('jobs')
  const copy = useTranslations('common.copy')
  const root = useTranslations()
  const role = useWorkspaceRole(workspaceId)
  const admin = allows(role, 'manage')
  const [logOpen, setLogOpen] = useState(false)
  const log = useJobLog(job.id, logOpen)
  const cancel = useCancelJob()
  const errorKey = jobErrorKey(job.error)
  const requester = requesterOf(job)

  return (
    <div className="flex flex-col gap-3 border-border-muted border-t bg-muted px-5 py-4">
      <p className="m-0 text-body-small text-fg-muted">
        {requester === null ? null : requester.kind === 'person' ? (
          `${t('list.by', { name: requester.name })} · `
        ) : (
          <>
            {t('list.byAgent', { name: requester.name })}
            {requester.requestId === null ? null : (
              <>
                {' ('}
                <Link href={routes.request(requester.requestId)}>{t('list.changeRequest')}</Link>
                {')'}
              </>
            )}
            {' · '}
          </>
        )}
        {job.exit_code === null ? null : `${t('list.exit', { code: job.exit_code })} · `}
        {t('list.attempt', { attempt: job.attempt })}
      </p>
      {job.error === null ? null : (
        <p className="m-0 text-body-small text-fg-danger">
          {errorKey === null ? job.error : translateKey(root, `jobs.${errorKey}`)}
        </p>
      )}
      {job.steps === null ? (
        job.state === 'finished' && !job.steps_reported ? (
          <p className="m-0 text-body-small text-fg-muted">{t('list.noSteps')}</p>
        ) : null
      ) : (
        <ol className="m-0 flex list-none flex-wrap gap-2 p-0">
          {job.steps.map((step) => (
            <li key={step.index}>
              <Badge tone={stepTone(step.status)}>
                {t('step', { index: step.index })} · {t(`stepStatus.${step.status}`)}
              </Badge>
            </li>
          ))}
        </ol>
      )}
      <div className="flex flex-wrap gap-2">
        {admin && job.has_log ? (
          <Button size="small" onClick={() => setLogOpen((value) => !value)}>
            {t(logOpen ? 'list.hideLog' : 'list.showLog')}
          </Button>
        ) : null}
        {job.state === 'queued' && allows(role, permissionFor(job.kind)) ? (
          <Button
            size="small"
            variant="danger"
            loading={cancel.isPending}
            onClick={() => cancel.mutate(job.id)}
          >
            {t('list.cancel')}
          </Button>
        ) : null}
      </div>
      {cancel.error === null ? null : (
        <p className="m-0 text-body-small text-fg-danger">
          {translateKey(root, errorCopyKey(cancel.error, 'generic'))}
        </p>
      )}
      {logOpen && log.data !== undefined ? (
        <CopyCorner value={log.data} label={copy('log')}>
          <pre className="m-0 max-h-80 overflow-auto rounded-medium border border-border-default bg-default py-3 pr-12 pl-3 font-mono text-body-small">
            {log.data}
          </pre>
        </CopyCorner>
      ) : null}
    </div>
  )
}
