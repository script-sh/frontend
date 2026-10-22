'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { routes } from '@/shared/config/routes'
import { Link } from '@/shared/ui/link'

export type PlaybookBreadcrumbProps = {
  playbookId: string
  title: string
  isCurrent: boolean
}

export function PlaybookBreadcrumb({
  playbookId,
  title,
  isCurrent,
}: PlaybookBreadcrumbProps): ReactNode {
  const t = useTranslations('playbooks.nav')

  return (
    <nav aria-label={t('breadcrumb')}>
      <ol className="m-0 flex list-none gap-2 p-0">
        <li className="min-w-0 truncate text-title-small">
          {isCurrent ? (
            <span aria-current="page">{title}</span>
          ) : (
            <Link href={routes.playbook(playbookId)}>{title}</Link>
          )}
        </li>
      </ol>
    </nav>
  )
}
