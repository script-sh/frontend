'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { useMachinesByIds } from '@/features/fleet'
import { useCurrentWorkspace } from '@/features/workspaces'
import { Flash } from '@/shared/ui/flash'
import { Skeleton } from '@/shared/ui/skeleton'
import type { Attribution } from '../api/changes'
import { useChangesCalendar, useFleetChanges } from '../model/use-changes'
import { AttributionFilter } from './attribution-filter'
import { ChangeCalendar } from './change-calendar'
import { ChangeFeed } from './change-feed'

export function FleetChanges(): ReactNode {
  const t = useTranslations('changes')
  const workspaceId = useCurrentWorkspace().current?.id ?? null
  const [attribution, setAttribution] = useState<Attribution | null>(null)
  const query = useFleetChanges(workspaceId, attribution)
  const calendar = useChangesCalendar(workspaceId)
  const items = query.data?.pages.flatMap((page) => page.items) ?? []
  const machines = useMachinesByIds(workspaceId ?? undefined, [
    ...new Set(items.map((item) => item.machine_id)),
  ])
  return (
    <div className="mx-auto flex w-full max-w-[var(--container-lg)] flex-col gap-6 px-4 py-8 md:px-10 md:py-12">
      <header className="flex flex-col gap-1.5">
        <h1 className="m-0 text-title-page">{t('title')}</h1>
        <p className="m-0 max-w-2xl text-body-medium text-fg-muted">{t('fleetLead')}</p>
      </header>
      {calendar.data !== undefined ? <ChangeCalendar days={calendar.data.days} /> : null}
      <AttributionFilter value={attribution} onChange={setAttribution} />
      {query.isError ? <Flash tone="danger">{t('failed')}</Flash> : null}
      {query.data === undefined && !query.isError ? (
        <Skeleton className="h-40 w-full" />
      ) : (
        <ChangeFeed
          items={items}
          hasMore={query.hasNextPage}
          loadingMore={query.isFetchingNextPage}
          onMore={() => query.fetchNextPage()}
          machineName={(id) => machines.data?.found.get(id)?.name}
        />
      )}
    </div>
  )
}
