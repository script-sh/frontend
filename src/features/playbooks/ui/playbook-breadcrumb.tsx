'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { routes } from '@/shared/config/routes'
import { IconChevronRight } from '@/shared/ui/icon'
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
  const t = useTranslations('playbooks')

  return (
    <nav aria-label={t('nav.breadcrumb')}>
      <ol className="m-0 flex list-none items-center gap-1.5 p-0 text-body-medium">
        <li>
          <Link href={routes.playbooks()} variant="muted">
            {t('list.title')}
          </Link>
        </li>
        <li aria-hidden="true" className="inline-flex text-fg-subtle">
          <IconChevronRight />
        </li>
        <li className="min-w-0 truncate">
          {isCurrent ? (
            <span aria-current="page" className="text-fg-default">
              {title}
            </span>
          ) : (
            <Link href={routes.playbook(playbookId)} variant="muted">
              {title}
            </Link>
          )}
        </li>
      </ol>
    </nav>
  )
}
