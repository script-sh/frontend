'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { cn } from '@/shared/lib/cn'
import { CopyButton } from '@/shared/ui/copy-button'
import { Input } from '@/shared/ui/input'
import type { DiskEntry, LogLine, ProcessRow, TreeNode } from '../api/inspections'
import { directChildren, formatBytes, priorityTone, searchLines, shareOf } from '../model/results'

function Bar({
  share,
  tone = 'accent',
}: {
  share: number
  tone?: 'accent' | 'attention'
}): ReactNode {
  return (
    <span aria-hidden="true" className="block h-2 w-full rounded-full bg-neutral-muted">
      <span
        className={cn(
          'block h-2 rounded-full',
          tone === 'attention' ? 'bg-[var(--fgColor-attention)]' : 'bg-[var(--fgColor-accent)]',
        )}
        style={{ width: `${share}%` }}
      />
    </span>
  )
}

export function ProcessesView({
  rows,
  sort,
}: {
  rows: readonly ProcessRow[]
  sort: string
}): ReactNode {
  const t = useTranslations('inspections.processes')
  const biggest = Math.max(
    0,
    ...rows.map((row) => (sort === 'memory' ? row.rss_mb : row.cpu_percent)),
  )
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-body-small">
        <thead>
          <tr className="text-left text-fg-muted">
            <th className="py-1 pr-3">{t('pid')}</th>
            <th className="py-1 pr-3">{t('command')}</th>
            <th className="py-1 pr-3">{t('user')}</th>
            <th className="py-1 pr-3 text-right">{t('cpu')}</th>
            <th className="py-1 pr-3 text-right">{t('memory')}</th>
            <th className="w-40 py-1" />
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.pid} className="border-border-muted border-t">
              <td className="py-1.5 pr-3 font-mono">{row.pid}</td>
              <td className="py-1.5 pr-3">{row.comm}</td>
              <td className="py-1.5 pr-3 text-fg-muted">{row.user}</td>
              <td className="py-1.5 pr-3 text-right">{row.cpu_percent.toFixed(1)}%</td>
              <td className="py-1.5 pr-3 text-right">{row.rss_mb.toFixed(0)} MB</td>
              <td className="py-1.5">
                <Bar share={shareOf(sort === 'memory' ? row.rss_mb : row.cpu_percent, biggest)} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function TreeView({
  nodes,
  truncated,
}: {
  nodes: readonly TreeNode[]
  truncated: boolean
}): ReactNode {
  const t = useTranslations('inspections.tree')
  const shown = nodes.slice(0, 40)
  const biggest = Math.max(0, ...shown.map((node) => node.total_rss_kb))
  return (
    <div className="flex flex-col gap-2">
      <p className="m-0 text-body-small text-fg-muted">{t('lead')}</p>
      <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
        {shown.map((node) => (
          <li
            key={node.pid}
            className="grid grid-cols-[minmax(8rem,14rem)_1fr_6rem] items-center gap-3 text-body-small"
          >
            <span className="truncate">
              {node.comm} <span className="font-mono text-fg-subtle">{node.pid}</span>
            </span>
            <Bar share={shareOf(node.total_rss_kb, biggest)} />
            <span className="text-right text-fg-muted">
              {formatBytes(node.total_rss_kb * 1024)}
            </span>
          </li>
        ))}
      </ul>
      {truncated || nodes.length > shown.length ? (
        <p className="m-0 text-body-small text-fg-subtle">
          {t('truncated', { count: String(shown.length) })}
        </p>
      ) : null}
    </div>
  )
}

const TONE_CLASS = {
  danger: 'text-fg-danger',
  attention: 'text-fg-attention',
  neutral: 'text-fg-default',
} as const

export function LogView({ lines }: { lines: readonly LogLine[] }): ReactNode {
  const t = useTranslations('inspections.log')
  const [query, setQuery] = useState('')
  const found = searchLines(lines, query)
  const text = found.map((line) => `${line.time} ${line.message}`).join('\n')
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <Input
          aria-label={t('search')}
          placeholder={t('search')}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <CopyButton value={text} label={t('copy')} />
      </div>
      {found.length === 0 ? (
        <p className="m-0 text-body-small text-fg-muted">{t('none')}</p>
      ) : (
        <pre className="m-0 max-h-96 overflow-auto rounded-medium border border-border-default bg-muted p-3 font-mono text-body-small">
          {found.map((line, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: journal lines have no id and never reorder
            <div key={index} className={TONE_CLASS[priorityTone(line.priority)]}>
              <span className="text-fg-subtle">{line.time.slice(11, 19)}</span> {line.message}
            </div>
          ))}
        </pre>
      )}
    </div>
  )
}

export function DiskView({
  path,
  entries,
  truncated,
  complete,
  onOpen,
}: {
  path: string
  entries: readonly DiskEntry[]
  truncated: boolean
  complete: boolean
  onOpen(path: string): void
}): ReactNode {
  const t = useTranslations('inspections.disk')
  const children = directChildren(entries, path)
  const total = entries.find((entry) => entry.path === path)?.bytes ?? 0
  return (
    <div className="flex flex-col gap-2">
      <p className="m-0 text-body-medium">
        <span className="font-mono">{path}</span> · {formatBytes(total)}
      </p>
      <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
        {children.map((entry) => (
          <li
            key={entry.path}
            className="grid grid-cols-[minmax(8rem,20rem)_1fr_6rem] items-center gap-3 text-body-small"
          >
            <button
              type="button"
              className="truncate text-left font-mono text-fg-accent hover:underline"
              onClick={() => onOpen(entry.path)}
            >
              {entry.path}
            </button>
            <Bar share={shareOf(entry.bytes, total)} />
            <span className="text-right text-fg-muted">{formatBytes(entry.bytes)}</span>
          </li>
        ))}
      </ul>
      {children.length === 0 ? (
        <p className="m-0 text-body-small text-fg-muted">{t('empty')}</p>
      ) : null}
      {!complete ? (
        <p className="m-0 text-body-small text-fg-attention">{t('incomplete')}</p>
      ) : null}
      {truncated ? <p className="m-0 text-body-small text-fg-subtle">{t('truncated')}</p> : null}
    </div>
  )
}
