'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { routes } from '@/shared/config/routes'
import { Tag } from '@/shared/ui/tag'
import { useFleetHealth } from '../model/use-health'

export function HealthSummaryStrip({ workspaceId }: { workspaceId: string | null }): ReactNode {
  const t = useTranslations('health')
  const query = useFleetHealth(workspaceId)
  const data = query.data
  if (data === undefined || data.average === null) return null
  return (
    <section
      aria-label={t('stripLabel')}
      className="flex flex-wrap items-center gap-2 rounded-large border border-border-default bg-default p-3"
    >
      <span className="text-body-small text-fg-muted">
        {t('stripLead', { average: data.average, scored: data.scored, machines: data.machines })}
      </span>
      {data.worst.slice(0, 3).map((item) => (
        <Link key={item.machine_id} href={routes.fleetMachine(item.machine_id)}>
          <Tag>
            {item.name}: {item.score}
          </Tag>
        </Link>
      ))}
    </section>
  )
}
