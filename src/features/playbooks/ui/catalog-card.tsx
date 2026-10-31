'use client'

import { useLocale, useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { routes } from '@/shared/config/routes'
import { cn } from '@/shared/lib/cn'
import { formatRelative } from '@/shared/lib/format/date'
import { IconArrowRight, IconFork } from '@/shared/ui/icon'
import { Link } from '@/shared/ui/link'
import type { CatalogItem } from '../api/catalog'
import { OsMark } from './os-mark'
import { TagList } from './tag-list'

export function CatalogCard({ item }: { item: CatalogItem }): ReactNode {
  const t = useTranslations('playbooks')
  const locale = useLocale()

  return (
    <Link
      href={routes.exploreEntry(item.playbook_id)}
      variant="plain"
      className={cn(
        'group relative flex w-full flex-col gap-4 overflow-hidden rounded-large border border-border-default bg-default p-5',
        'shadow-[var(--shadow-resting-medium)] transition-[border-color,transform,box-shadow] duration-[var(--duration-medium)] ease-[var(--easing)]',
        'hover:-translate-y-0.5 hover:border-border-neutral-emphasis hover:shadow-[var(--shadow-floating-small)]',
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <OsMark targets={item.targets} />
        <span className="truncate text-body-small text-fg-subtle">{item.author.name}</span>
      </div>

      <div className="flex min-w-0 flex-col gap-1">
        <h3 className="m-0 truncate text-title-small text-fg-default">{item.title}</h3>
        <p className="m-0 text-body-small text-fg-muted">
          {t('versions.version', { number: item.version_number })}
          {' · '}
          {t('list.steps', { count: item.step_count })}
          {' · '}
          {t('catalog.published', { time: formatRelative(item.published_at, locale) })}
        </p>
      </div>

      {item.tags.length === 0 ? null : <TagList tags={item.tags} limit={3} linked={false} />}

      <div className="mt-auto flex items-center justify-between gap-3 border-border-muted border-t pt-4">
        <span className="inline-flex items-center gap-3 text-body-small text-fg-muted">
          <span>{t('catalog.pulls', { count: item.pulls_30d })}</span>
          <span className="inline-flex items-center gap-1">
            <IconFork />
            {item.forks}
          </span>
        </span>
        <span className="inline-flex items-center gap-1.5 text-body-small text-fg-subtle transition-colors group-hover:text-fg-default">
          {t('catalog.open')}
          <IconArrowRight />
        </span>
      </div>
    </Link>
  )
}
