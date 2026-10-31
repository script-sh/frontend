'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { useWorkspaceScope } from '@/features/workspaces'
import { routes } from '@/shared/config/routes'
import { usePathname } from '@/shared/i18n/navigation'
import { cn } from '@/shared/lib/cn'
import { Link } from '@/shared/ui/link'
import { Skeleton } from '@/shared/ui/skeleton'
import { playbooksQueryOptions } from '../model/queries'
import { OsDot } from './os-mark'

const SKELETON_ROWS = [1, 2, 3]

export function PlaybookNavList(): ReactNode {
  const t = useTranslations('playbooks.sidebar')
  const pathname = usePathname()
  const query = useQuery(playbooksQueryOptions(useWorkspaceScope(), 1))

  if (query.error !== null) return null

  return (
    <section className="flex min-h-0 flex-col gap-1">
      <h2 className="m-0 px-2.5 pb-1 text-body-small text-fg-subtle text-weight-medium uppercase tracking-wider">
        {t('title')}
      </h2>
      {query.data === undefined ? (
        <div className="flex flex-col gap-2 px-2.5">
          {SKELETON_ROWS.map((row) => (
            <Skeleton key={row} height={18} radius="medium" />
          ))}
        </div>
      ) : query.data.items.length === 0 ? (
        <p className="m-0 px-2.5 text-body-small text-fg-subtle">{t('empty')}</p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
          {query.data.items.map((playbook) => {
            const href = routes.playbook(playbook.id)
            const active = pathname === href || pathname.startsWith(`${href}/`)
            return (
              <li key={playbook.id} className="min-w-0">
                <Link
                  href={href}
                  variant="plain"
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-2.5 rounded-medium px-2.5 py-1.5 text-body-medium transition-colors duration-[var(--duration-fast)]',
                    active
                      ? 'bg-selected text-fg-default'
                      : 'text-fg-muted hover:bg-hover hover:text-fg-default',
                  )}
                >
                  <OsDot targets={playbook.default_targets} />
                  <span className="truncate">{playbook.title}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
