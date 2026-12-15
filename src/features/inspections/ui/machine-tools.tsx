'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import type { MachineFacts } from '@/features/fleet'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { Button } from '@/shared/ui/button'
import { Flash } from '@/shared/ui/flash'
import { Segmented } from '@/shared/ui/segmented'
import { Select } from '@/shared/ui/select'
import { Skeleton } from '@/shared/ui/skeleton'
import { INSPECTIONS, type InspectionName, type InspectionParams } from '../api/inspections'
import { asDisk, asLog, asProcesses, asTree } from '../model/results'
import { useInspection, useRunInspection } from '../model/use-inspection'
import { DiskView, LogView, ProcessesView, TreeView } from './inspection-views'

const OWN_ERRORS = new Set(['agent_too_old', 'no_machines', 'signing_off', 'invalid_params'])

function Failure({ error }: { error: unknown }): ReactNode {
  const root = useTranslations()
  const problem = ApiError.is(error) ? error : normalizeThrown(error)
  if (OWN_ERRORS.has(problem.code))
    return <Flash tone="danger">{translateKey(root, `inspections.errors.${problem.code}`)}</Flash>
  return <Flash tone="danger">{translateKey(root, errorCopyKey(problem, 'generic'))}</Flash>
}

export function MachineTools({
  machineId,
  facts,
}: {
  machineId: string
  facts: MachineFacts | null
}): ReactNode {
  const t = useTranslations('inspections')
  const [tool, setTool] = useState<InspectionName>('top_processes')
  const [sort, setSort] = useState<'cpu' | 'memory'>('cpu')
  const services = facts?.services.map((service) => service.name) ?? []
  const mounts = facts?.disks.map((disk) => disk.mount) ?? []
  const [unit, setUnit] = useState('')
  const [mount, setMount] = useState('')
  const [jobId, setJobId] = useState<string | null>(null)
  const run = useRunInspection(machineId)
  const inspection = useInspection(jobId)

  function start(name: InspectionName, params: InspectionParams): void {
    run.mutate({ inspection: name, params }, { onSuccess: (queued) => setJobId(queued.job_id) })
  }

  function launch(): void {
    if (tool === 'top_processes') start(tool, { sort, limit: 15 })
    else if (tool === 'process_tree') start(tool, {})
    else if (tool === 'service_log')
      start(tool, { unit: unit || (services[0] ?? ''), lines: 200, priority: 'warning' })
    else start(tool, { path: mount || (mounts[0] ?? '/'), depth: 2 })
  }

  const unusable =
    (tool === 'service_log' && services.length === 0) ||
    (tool === 'disk_usage' && mounts.length === 0)
  const data = inspection.data
  const state = data?.job.state
  const waiting = run.isPending || state === 'queued' || state === 'running'

  return (
    <div className="flex flex-col gap-4">
      <p className="m-0 max-w-2xl text-body-medium text-fg-muted">{t('lead')}</p>
      <Segmented
        label={t('toolLabel')}
        value={tool}
        options={INSPECTIONS.map((name) => ({ value: name, label: t(`tools.${name}`) }))}
        onChange={(next) => {
          setTool(next)
          setJobId(null)
        }}
      />
      <div className="flex flex-wrap items-end gap-3">
        {tool === 'top_processes' ? (
          <Segmented
            label={t('sortLabel')}
            value={sort}
            options={[
              { value: 'cpu', label: t('sort.cpu') },
              { value: 'memory', label: t('sort.memory') },
            ]}
            onChange={(next) => setSort(next === 'memory' ? 'memory' : 'cpu')}
          />
        ) : null}
        {tool === 'service_log' && services.length > 0 ? (
          <Select
            aria-label={t('unit')}
            value={unit || services[0]}
            onChange={(event) => setUnit(event.target.value)}
            options={services.map((name) => ({ value: name, label: name }))}
          />
        ) : null}
        {tool === 'disk_usage' && mounts.length > 0 ? (
          <Select
            aria-label={t('mount')}
            value={mount || mounts[0]}
            onChange={(event) => setMount(event.target.value)}
            options={mounts.map((name) => ({ value: name, label: name }))}
          />
        ) : null}
        <Button onClick={launch} loading={waiting} disabled={unusable}>
          {t('run')}
        </Button>
      </div>
      {unusable ? <Flash tone="info">{t('needsFacts')}</Flash> : null}
      {run.isError ? <Failure error={run.error} /> : null}
      {inspection.isError ? <Failure error={inspection.error} /> : null}
      {waiting && data === undefined ? <Skeleton height={120} radius="medium" /> : null}
      {data !== undefined && waiting ? (
        <p className="m-0 text-body-small text-fg-muted">{t('waiting')}</p>
      ) : null}
      {data?.job.state === 'finished' && data.job.outcome === 'failed' ? (
        <Flash tone="danger">{data.job.error ?? t('failed')}</Flash>
      ) : null}
      {data?.result_expired ? <Flash tone="info">{t('expired')}</Flash> : null}
      {data?.result != null ? (
        <Result data={data} onOpen={(path) => start('disk_usage', { path, depth: 2 })} />
      ) : null}
    </div>
  )
}

function Result({
  data,
  onOpen,
}: {
  data: NonNullable<ReturnType<typeof useInspection>['data']>
  onOpen(path: string): void
}): ReactNode {
  const processes = asProcesses(data.result)
  const tree = asTree(data.result)
  const log = asLog(data.result)
  const disk = asDisk(data.result)
  if (processes !== null) {
    return (
      <ProcessesView
        rows={processes}
        sort={data.result !== null && 'sort' in data.result ? data.result.sort : 'cpu'}
      />
    )
  }
  if (tree !== null) return <TreeView nodes={tree.nodes} truncated={tree.truncated} />
  if (log !== null) return <LogView lines={log} />
  if (disk !== null) return <DiskView {...disk} onOpen={onOpen} />
  return null
}
