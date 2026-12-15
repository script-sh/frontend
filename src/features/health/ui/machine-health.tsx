'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { translateKey } from '@/shared/i18n/translate-key'
import { Meter } from '@/shared/ui/chart/meter'
import { Panel, PanelHeader } from '@/shared/ui/panel'
import { Skeleton } from '@/shared/ui/skeleton'
import { HEALTH_CATEGORIES } from '../api/health'
import { coveragePercent, toneOf, toneOfScore } from '../model/grade'
import { useMachineHealth } from '../model/use-health'
import { HealthRing } from './health-ring'

export function MachineHealth({ machineId }: { machineId: string }): ReactNode {
  const t = useTranslations('health')
  const root = useTranslations()
  const query = useMachineHealth(machineId)
  const health = query.data
  if (health === undefined) {
    return query.isError ? null : <Skeleton className="h-40 w-full" />
  }
  return (
    <Panel>
      <PanelHeader title={t('title')} description={t('description')} />
      <div className="flex flex-col gap-5 p-5 lg:flex-row lg:items-start">
        <div className="flex items-center gap-4">
          <HealthRing
            score={health.score}
            tone={toneOf(health.grade)}
            label={t('ringLabel', { score: health.score ?? 0 })}
          />
          <div className="flex flex-col gap-1">
            <span className="text-title-small text-fg-default">{t(`grades.${health.grade}`)}</span>
            <span className="text-body-small text-fg-muted">
              {t('coverage', { percent: coveragePercent(health.coverage) })}
            </span>
          </div>
        </div>
        {health.score === null ? (
          <p className="m-0 text-body-medium text-fg-muted">{t('silent')}</p>
        ) : (
          <div className="grid flex-1 gap-5 md:grid-cols-2">
            <div className="flex flex-col gap-3">
              {HEALTH_CATEGORIES.map((category) => (
                <Meter
                  key={category}
                  label={t(`categories.${category}`)}
                  value={health.categories[category] ?? 0}
                  tone={toneOfScore(health.categories[category] ?? 0)}
                  valueLabel={String(health.categories[category] ?? 0)}
                />
              ))}
            </div>
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {health.deductions.length === 0 ? (
                <li className="text-body-small text-fg-muted">{t('noDeductions')}</li>
              ) : (
                health.deductions.map((item) => (
                  <li key={item.check} className="flex items-baseline justify-between gap-3">
                    <span className="text-body-small text-fg-default">
                      {translateKey(root, `health.checks.${item.check}`)}
                      <span className="text-fg-muted"> · {item.evidence}</span>
                    </span>
                    <span className="text-body-small text-fg-danger tabular-nums">
                      −{item.points}
                    </span>
                  </li>
                ))
              )}
            </ul>
          </div>
        )}
      </div>
    </Panel>
  )
}
