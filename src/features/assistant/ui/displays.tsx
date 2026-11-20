'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { translateKey } from '@/shared/i18n/translate-key'
import { DataTable } from '@/shared/ui/chart/data-table'
import { SeriesChart } from '@/shared/ui/chart/series-chart'
import type { ChartValue, TableValue } from '../model/display-parts'
import { knownCapability } from '../model/labels'

function lowerFirst(text: string): string {
  const first = text.charAt(0)
  return first.toLowerCase() + text.slice(1)
}

function useDrawnFrom(sources: readonly string[]): string {
  const t = useTranslations('assistant.displays')
  const capabilities = useTranslations('assistant.capabilities')
  const labels = sources.map((name) =>
    knownCapability(name) ? lowerFirst(translateKey(capabilities, name)) : name,
  )
  return t('drawnFrom', { sources: labels.join(', ') })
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
