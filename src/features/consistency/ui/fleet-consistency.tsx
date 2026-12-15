'use client'

import { useTranslations } from 'next-intl'
import { type FormEvent, type ReactNode, useState } from 'react'
import { useCurrentWorkspace } from '@/features/workspaces'
import { routes } from '@/shared/config/routes'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import { Flash } from '@/shared/ui/flash'
import { Input } from '@/shared/ui/input'
import { Link } from '@/shared/ui/link'
import { Skeleton } from '@/shared/ui/skeleton'
import { type CellState, deviations, matrixRows } from '../model/matrix'
import { useConsistency } from '../model/use-consistency'

const CELL_CLASS: Record<CellState, string> = {
  majority: 'text-fg-muted',
  different: 'bg-[var(--bgColor-attention-muted)] text-[var(--fgColor-attention)]',
  missing: 'bg-[var(--bgColor-danger-muted)] text-[var(--fgColor-danger)]',
}

export function FleetConsistency(): ReactNode {
  const t = useTranslations('consistency')
  const workspaceId = useCurrentWorkspace().current?.id ?? null
  const [draft, setDraft] = useState('role')
  const [label, setLabel] = useState('role')
  const [value, setValue] = useState<string | undefined>(undefined)
  const query = useConsistency(workspaceId, label, value)
  const data = query.data
  const machines = data?.machines ?? []
  const rows = matrixRows(machines, data?.rows ?? [])
  const off = deviations(rows)

  function submit(event: FormEvent): void {
    event.preventDefault()
    const next = draft.trim()
    if (next.length === 0) return
    setLabel(next)
    setValue(undefined)
  }

  return (
    <div className="mx-auto flex w-full max-w-[var(--container-lg)] flex-col gap-6 px-4 py-8 md:px-10 md:py-12">
      <header className="flex flex-col gap-1.5">
        <h1 className="m-0 text-title-page">{t('title')}</h1>
        <p className="m-0 max-w-2xl text-body-medium text-fg-muted">{t('lead')}</p>
      </header>

      <form className="flex flex-wrap items-center gap-2" onSubmit={submit}>
        <label className="text-body-small text-fg-muted" htmlFor="consistency-label">
          {t('label')}
        </label>
        <div className="w-40">
          <Input
            id="consistency-label"
            size="medium"
            monospace
            value={draft}
            maxLength={63}
            onChange={(event) => setDraft(event.target.value)}
          />
        </div>
        <Button type="submit">{t('apply')}</Button>
      </form>

      {data !== undefined && data.groups.length > 0 ? (
        <fieldset className="m-0 flex min-w-0 flex-wrap gap-2 border-0 p-0">
          <legend className="sr-only">{t('groups')}</legend>
          {data.groups.map((group) => (
            <Button
              key={group.value}
              variant={group.value === data.value ? 'primary' : 'default'}
              aria-pressed={group.value === data.value}
              onClick={() => setValue(group.value)}
            >
              {label}={group.value} · {group.machines}
            </Button>
          ))}
        </fieldset>
      ) : null}

      {query.isError ? <Flash tone="danger">{t('failed')}</Flash> : null}
      {data === undefined && !query.isError ? <Skeleton height={200} radius="medium" /> : null}
      {data !== undefined && data.groups.length === 0 ? (
        <Flash tone="info">{t('noGroups', { label })}</Flash>
      ) : null}
      {data !== undefined && data.groups.length > 0 && machines.length < 2 ? (
        <Flash tone="info">{t('needTwo')}</Flash>
      ) : null}
      {data !== undefined && data.without_inventory > 0 ? (
        <Flash tone="warning">{t('silent', { count: data.without_inventory })}</Flash>
      ) : null}

      {data !== undefined && machines.length >= 2 ? (
        rows.length === 0 ? (
          <Flash tone="success">{t('same', { count: machines.length })}</Flash>
        ) : (
          <div className="flex flex-col gap-2">
            <p className="m-0 text-body-small text-fg-muted">
              {t('summary', { packages: rows.length, machines: machines.length })}
              {data.more_rows ? ` ${t('more')}` : ''}
            </p>
            <div className="overflow-x-auto rounded-large border border-border-default">
              <table className="w-full border-collapse text-body-small">
                <thead>
                  <tr>
                    <th scope="col" className="sticky left-0 bg-default p-2 text-left">
                      {t('package')}
                    </th>
                    {machines.map((machine) => (
                      <th key={machine.id} scope="col" className="p-2 text-left font-medium">
                        <Link href={routes.fleetMachine(machine.id)}>{machine.name}</Link>
                        {(off.get(machine.id) ?? 0) > 0 ? (
                          <span className="ml-1 text-fg-muted">({off.get(machine.id)})</span>
                        ) : null}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.name} className="border-t border-border-default">
                      <th
                        scope="row"
                        className="sticky left-0 bg-default p-2 text-left font-mono font-normal"
                      >
                        {row.name}
                      </th>
                      {row.cells.map((cell) => (
                        <td
                          key={cell.machineId}
                          className={cn('p-2 font-mono', CELL_CLASS[cell.state])}
                        >
                          {cell.version ?? t('missing')}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : null}
    </div>
  )
}
