import { z } from 'zod'

export const MAX_SUGGESTIONS = 3
export const SUGGESTION_MIN = 3
export const SUGGESTION_MAX = 80
export const MAX_SERIES = 6
export const MAX_POINTS = 200
export const MAX_COLUMNS = 12
export const MAX_ROWS = 100
export const LABEL_MAX = 80
export const CELL_MAX = 200
export const MAX_SOURCES = 40

const schema1 = z.literal(1)
const finite = z.number().refine(Number.isFinite)
const label = z.string().max(LABEL_MAX)
const sources = z.array(z.string().min(1).max(LABEL_MAX)).min(1).max(MAX_SOURCES)

export type ChartKind = 'bar' | 'line' | 'area' | 'pie'

export type ChartValue = {
  kind: ChartKind
  title: string
  unit: string | null
  x: string[]
  series: { name: string; values: number[] }[]
  sources: string[]
}

export type TableCell = string | number

export type TableValue = {
  columns: string[]
  rows: TableCell[][]
  sources: string[]
}

export const suggestionsBody = z.object({
  schema: schema1,
  items: z.array(z.string().min(SUGGESTION_MIN).max(SUGGESTION_MAX)).min(1).max(MAX_SUGGESTIONS),
})

const chartBody = z
  .object({
    schema: schema1,
    kind: z.enum(['bar', 'line', 'area', 'pie']),
    title: label,
    unit: label.nullish(),
    x: z.array(label).min(1).max(MAX_POINTS),
    series: z
      .array(z.object({ name: label, values: z.array(finite).min(1).max(MAX_POINTS) }))
      .min(1)
      .max(MAX_SERIES),
    sources,
  })
  .refine((chart) => chart.series.every((series) => series.values.length === chart.x.length))
  .refine((chart) => chart.kind !== 'pie' || chart.series.length === 1)

const tableBody = z
  .object({
    schema: schema1,
    columns: z.array(label).min(1).max(MAX_COLUMNS),
    rows: z
      .array(z.array(z.union([z.string().max(CELL_MAX), finite])))
      .min(1)
      .max(MAX_ROWS),
    sources,
  })
  .refine((table) => table.rows.every((row) => row.length === table.columns.length))

export function parseChart(body: unknown): ChartValue | null {
  const parsed = chartBody.safeParse(body)
  if (!parsed.success) return null
  const { kind, title, unit, x, series, sources: from } = parsed.data
  return { kind, title, unit: unit ?? null, x, series, sources: from }
}

export function parseTable(body: unknown): TableValue | null {
  const parsed = tableBody.safeParse(body)
  if (!parsed.success) return null
  const { columns, rows, sources: from } = parsed.data
  return { columns, rows, sources: from }
}
