'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { Flash } from '@/shared/ui/flash'
import { Skeleton } from '@/shared/ui/skeleton'
import type { Attribution } from '../api/changes'
import { useMachineChanges } from '../model/use-changes'
import { AttributionFilter } from './attribution-filter'
import { ChangeFeed } from './change-feed'

export function MachineTimeline({ machineId }: { machineId: string }): ReactNode {
  const t = useTranslations('changes')
  const [attribution, setAttribution] = useState<Attribution | null>(null)
  const query = useMachineChanges(machineId, attribution)
  const items = query.data?.pages.flatMap((page) => page.items) ?? []
  return (
    <div className="flex flex-col gap-4">
      <p className="m-0 max-w-2xl text-body-medium text-fg-muted">{t('machineLead')}</p>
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
        />
      )}
    </div>
  )
}
