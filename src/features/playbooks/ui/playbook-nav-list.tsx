'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { routes } from '@/shared/config/routes'
import { Link } from '@/shared/ui/link'
import { Skeleton } from '@/shared/ui/skeleton'
import { playbooksQueryOptions } from '../model/queries'

const SKELETON_ROWS = [1, 2, 3]

export function PlaybookNavList(): ReactNode {
  const t = useTranslations('playbooks.sidebar')
  const query = useQuery(playbooksQueryOptions(1))

  if (query.error !== null) return null

  return (
    <section className="flex min-h-0 flex-col gap-2">
      <h2 className="m-0 text-body-small text-fg-muted text-weight-semibold">{t('title')}</h2>
      {query.data === undefined ? (
        <div className="flex flex-col gap-2">
          {SKELETON_ROWS.map((row) => (
            <Skeleton key={row} height={20} radius="medium" />
          ))}
        </div>
      ) : query.data.items.length === 0 ? (
        <p className="m-0 text-body-small text-fg-muted">{t('empty')}</p>
      ) : (
        <ul className="m-0 flex max-h-96 list-none flex-col gap-1 overflow-y-auto p-0">
          {query.data.items.map((playbook) => (
            <li key={playbook.id} className="min-w-0">
              <Link
                href={routes.playbook(playbook.id)}
                variant="plain"
                className="block truncate rounded-medium px-2 py-1 text-body-medium hover:bg-hover"
              >
                {playbook.title}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
