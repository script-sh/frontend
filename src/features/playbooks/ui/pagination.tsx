'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import type { Href } from '@/shared/config/routes'
import { cn } from '@/shared/lib/cn'
import {
  IconChevronLeft,
  IconChevronRight,
  IconChevronsLeft,
  IconChevronsRight,
} from '@/shared/ui/icon'
import { Link } from '@/shared/ui/link'

export type PaginationProps = {
  page: number
  totalPages: number
  hrefFor(page: number): Href
}

type Slot = { kind: 'page'; value: number } | { kind: 'gap'; id: 'start' | 'end' }

const WINDOW_RADIUS = 1
const INLINE_LIMIT = 7

export function pageSlots(page: number, totalPages: number): Slot[] {
  if (totalPages <= INLINE_LIMIT) {
    return Array.from({ length: totalPages }, (_, index) => ({
      kind: 'page',
      value: index + 1,
    }))
  }

  const first = 1
  const last = totalPages
  const from = Math.min(Math.max(page - WINDOW_RADIUS, first + 1), last - WINDOW_RADIUS * 2 - 1)
  const to = Math.max(Math.min(page + WINDOW_RADIUS, last - 1), first + WINDOW_RADIUS * 2 + 1)

  const slots: Slot[] = [{ kind: 'page', value: first }]
  if (from > first + 1) slots.push({ kind: 'gap', id: 'start' })
  for (let value = from; value <= to; value += 1) slots.push({ kind: 'page', value })
  if (to < last - 1) slots.push({ kind: 'gap', id: 'end' })
  slots.push({ kind: 'page', value: last })
  return slots
}

const STEP_CLASS =
  'inline-flex h-[var(--control-medium-size)] min-w-[var(--control-medium-size)] items-center justify-center rounded-medium px-2 text-body-small'

export function Pagination({ page, totalPages, hrefFor }: PaginationProps): ReactNode {
  const t = useTranslations('playbooks.pagination')
  if (totalPages <= 1) return null

  const atStart = page === 1
  const atEnd = page === totalPages

  return (
    <nav aria-label={t('label')} className="flex items-center justify-center gap-1">
      {atStart ? null : (
        <>
          <Link
            href={hrefFor(1)}
            variant="plain"
            aria-label={t('first')}
            className={cn(STEP_CLASS, 'text-fg-muted hover:bg-hover')}
          >
            <IconChevronsLeft />
          </Link>
          <Link
            href={hrefFor(page - 1)}
            variant="plain"
            aria-label={t('previous')}
            className={cn(STEP_CLASS, 'text-fg-muted hover:bg-hover')}
          >
            <IconChevronLeft />
          </Link>
        </>
      )}
      {pageSlots(page, totalPages).map((slot) =>
        slot.kind === 'gap' ? (
          <span
            key={`gap-${slot.id}`}
            aria-hidden="true"
            className={cn(STEP_CLASS, 'text-fg-subtle')}
          >
            …
          </span>
        ) : (
          <Link
            key={slot.value}
            href={hrefFor(slot.value)}
            variant="plain"
            aria-label={t('page', { number: slot.value })}
            aria-current={slot.value === page ? 'page' : undefined}
            className={cn(
              STEP_CLASS,
              slot.value === page
                ? 'border border-border-default bg-neutral-muted text-fg-default'
                : 'text-fg-muted hover:bg-hover',
            )}
          >
            {slot.value}
          </Link>
        ),
      )}
      {atEnd ? null : (
        <>
          <Link
            href={hrefFor(page + 1)}
            variant="plain"
            aria-label={t('next')}
            className={cn(STEP_CLASS, 'text-fg-muted hover:bg-hover')}
          >
            <IconChevronRight />
          </Link>
          <Link
            href={hrefFor(totalPages)}
            variant="plain"
            aria-label={t('last')}
            className={cn(STEP_CLASS, 'text-fg-muted hover:bg-hover')}
          >
            <IconChevronsRight />
          </Link>
        </>
      )}
    </nav>
  )
}
