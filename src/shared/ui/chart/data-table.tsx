import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

export type DataTableProps = {
  title: string
  columns: readonly string[]
  rows: readonly (readonly (string | number)[])[]
}

function numericColumns(
  columns: readonly string[],
  rows: readonly (readonly (string | number)[])[],
): boolean[] {
  return columns.map((_, column) => rows.every((row) => typeof row[column] === 'number'))
}

export function DataTable({ title, columns, rows }: DataTableProps): ReactNode {
  const numeric = numericColumns(columns, rows)
  const heads = columns.map((name, column) => ({ name, column, id: `${column}:${name}` }))
  const body = rows.map((cells, row) => ({
    row,
    cells: cells.map((value, column) => ({ value, column, id: `${row}:${column}` })),
  }))
  return (
    <section
      aria-label={title}
      className="max-w-full overflow-x-auto rounded-medium border border-border-default focus-visible:outline-2 focus-visible:outline-[var(--focus-ringColor)]"
    >
      <table className="w-full border-collapse text-body-small">
        <caption className="sr-only">{title}</caption>
        <thead>
          <tr className="bg-muted text-fg-muted">
            {heads.map((head) => (
              <th
                key={head.id}
                scope="col"
                className={cn(
                  'whitespace-nowrap px-3 py-1.5 font-normal',
                  numeric[head.column] ? 'text-right' : 'text-left',
                )}
              >
                {head.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {body.map((line) => (
            <tr key={line.row} className="border-border-muted border-t">
              {line.cells.map((cell) => (
                <td
                  key={cell.id}
                  className={cn(
                    'px-3 py-1.5 text-fg-default',
                    typeof cell.value === 'number'
                      ? 'whitespace-nowrap text-right tabular-nums'
                      : 'text-left',
                  )}
                >
                  {cell.value}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
