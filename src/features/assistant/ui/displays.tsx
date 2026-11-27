'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { useCapabilitySources } from '@/shared/i18n/capability-sources'
import { DataTable } from '@/shared/ui/chart/data-table'
import { SeriesChart } from '@/shared/ui/chart/series-chart'
import type { ChartValue, TableValue } from '../model/display-parts'

function useDrawnFrom(sources: readonly string[]): string {
  const t = useTranslations('assistant.displays')
  const sourcesOf = useCapabilitySources()
  return t('drawnFrom', { sources: sourcesOf(sources) })
}

export function ChartView({ chart }: { chart: ChartValue }): ReactNode {
  const t = useTranslations('assistant.displays')
  const caption = useDrawnFrom(chart.sources)
  return (
    <SeriesChart
      kind={chart.kind}
      title={chart.title}
      unit={chart.unit}
      x={chart.x}
      series={chart.series}
      caption={caption}
      showTableLabel={t('showTable')}
      hideTableLabel={t('hideTable')}
      categoryHeader={t('category')}
    />
  )
}

export function TableView({ table }: { table: TableValue }): ReactNode {
  const caption = useDrawnFrom(table.sources)
  return (
    <div className="flex flex-col gap-2">
      <DataTable title={caption} columns={table.columns} rows={table.rows} />
      <p className="m-0 text-body-small text-fg-subtle">{caption}</p>
    </div>
  )
}
