'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { routes } from '@/shared/config/routes'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { IconFork } from '@/shared/ui/icon'
import { Link } from '@/shared/ui/link'
import { getVersion } from '../api/get-version'

export function ForkedFrom({ versionId }: { versionId: string }): ReactNode {
  const t = useTranslations('playbooks.fork')
  const source = useQuery({
    queryKey: queryKeys.forkSource(versionId),
    queryFn: () => getVersion(versionId),
    retry: false,
    staleTime: Number.POSITIVE_INFINITY,
  })

  return (
    <p className="m-0 inline-flex items-center gap-2 text-body-small text-fg-muted">
      <IconFork />
      {source.data === undefined ? (
        source.isPending ? (
          t('forkedFrom')
        ) : (
          t('forkedFromHidden')
        )
      ) : (
        <Link href={routes.playbookVersion(source.data.playbook_id, versionId)}>
          {t('forkedFromVersion', { number: source.data.version_number })}
        </Link>
      )}
    </p>
  )
}
