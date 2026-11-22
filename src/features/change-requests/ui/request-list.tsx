'use client'

import { useLocale, useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { useCurrentWorkspace } from '@/features/workspaces'
import { routes } from '@/shared/config/routes'
import { useRouter } from '@/shared/i18n/navigation'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { formatRelative } from '@/shared/lib/format/date'
import { ApiError } from '@/shared/lib/http/api-error'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Flash } from '@/shared/ui/flash'
import { Link } from '@/shared/ui/link'
import { Segmented } from '@/shared/ui/segmented'
import { Skeleton } from '@/shared/ui/skeleton'
import { type ChangeRequest, REQUESTS_PAGE } from '../api/change-requests'
import { rationalePreview } from '../model/request-view'
import { useChangeRequests } from '../model/use-change-requests'
import { RequestStateBadge, RolloutStateBadge } from './state-badges'

function Row({ request }: { request: ChangeRequest }): ReactNode {
  const t = useTranslations('changeRequests.list')
  const locale = useLocale()
  return (
    <li className="px-4 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <Link href={routes.request(request.id)} className="text-body-medium text-weight-medium">
          {request.playbook_title}
        </Link>
        {request.kind === 'create' ? <Badge tone="accent">{t('newPlaybook')}</Badge> : null}
        <RequestStateBadge state={request.state} />
        {request.rollout_state === 'none' ? null : (
          <RolloutStateBadge state={request.rollout_state} />
        )}
      </div>
      <p className="m-0 mt-1 truncate text-body-small text-fg-default">
        {rationalePreview(request.rationale)}
      </p>
      <p className="m-0 mt-0.5 text-body-small text-fg-muted">
        {t('byOperator', {
          name: request.operator.name,
          time: formatRelative(request.created_at, locale),
        })}
      </p>
    </li>
  )
}

function Listing({
  workspaceId,
  all,
  page,
}: {
  workspaceId: string
  all: boolean
  page: number
}): ReactNode {
  const t = useTranslations('changeRequests.list')
  const root = useTranslations()
  const router = useRouter()
  const requests = useChangeRequests(workspaceId, all ? undefined : 'pending', page)

  if (requests.data === undefined) {
    if (requests.error !== null) {
      const error = ApiError.is(requests.error) ? requests.error : null
      return (
        <Flash tone="danger">
          <div className="flex flex-col items-start gap-3">
            <span>
              {error === null
                ? root('errors.unknown')
                : translateKey(root, errorCopyKey(error, 'generic'))}
            </span>
            <Button onClick={() => void requests.refetch()}>{root('errors.tryAgain')}</Button>
          </div>
        </Flash>
      )
    }
    return <Skeleton height={160} radius="medium" />
  }

  const pages = Math.max(1, Math.ceil(requests.data.total / REQUESTS_PAGE))
  const go = (next: number): void =>
    router.push(routes.requests({ state: all ? 'all' : undefined, page: next }))

  if (requests.data.items.length === 0) {
    return (
      <div className="flex flex-col items-start gap-2 rounded-large border border-border-default border-dashed px-6 py-10">
        <p className="m-0 text-title-small">{all ? t('emptyAll') : t('emptyPending')}</p>
        <p className="m-0 max-w-2xl text-body-medium text-fg-muted">{t('emptyHint')}</p>
        <Link href={routes.home()} variant="plain" tabIndex={-1} className="mt-2">
          <Button variant="primary">{t('emptyAction')}</Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <ul className="m-0 flex list-none flex-col divide-y divide-[var(--borderColor-muted)] rounded-large border border-border-default bg-default p-0">
        {requests.data.items.map((request) => (
          <Row key={request.id} request={request} />
        ))}
      </ul>
      {pages > 1 ? (
        <div className="flex items-center gap-2">
          <Button size="small" disabled={page <= 1} onClick={() => go(page - 1)}>
            {t('previous')}
          </Button>
          <span className="text-body-small text-fg-muted">{t('pageOf', { page, pages })}</span>
          <Button size="small" disabled={page >= pages} onClick={() => go(page + 1)}>
            {t('next')}
          </Button>
        </div>
      ) : null}
    </div>
  )
}

export function RequestList({ all, page }: { all: boolean; page: number }): ReactNode {
  const t = useTranslations('changeRequests.list')
  const router = useRouter()
  const { current } = useCurrentWorkspace()

  return (
    <div className="mx-auto flex w-full max-w-[var(--container-md)] flex-col gap-6 px-4 py-8 md:px-6 md:py-10">
      <header className="flex flex-col gap-1.5">
        <h1 className="m-0 text-title-page">{t('title')}</h1>
        <p className="m-0 text-body-medium text-fg-muted">{t('subtitle')}</p>
      </header>
      {current === undefined ? (
        <Skeleton height={160} radius="medium" />
      ) : (
        <>
          <Segmented<'pending' | 'all'>
            label={t('filter')}
            value={all ? 'all' : 'pending'}
            options={[
              { value: 'pending', label: t('pending') },
              { value: 'all', label: t('all') },
            ]}
            onChange={(next) =>
              router.push(routes.requests({ state: next === 'all' ? 'all' : undefined }))
            }
          />
          <Listing key={`${current.id}:${all}`} workspaceId={current.id} all={all} page={page} />
        </>
      )}
    </div>
  )
}
