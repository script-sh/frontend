'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { routes } from '@/shared/config/routes'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { Flash } from '@/shared/ui/flash'
import { Link } from '@/shared/ui/link'
import { deleteListing, getListing, putListing } from '../api/catalog'
import type { VisibilityValue } from '../api/types'

export function ListingSection({
  playbookId,
  visibility,
}: {
  playbookId: string
  visibility: VisibilityValue
}): ReactNode {
  const t = useTranslations('playbooks.settings.listing')
  const root = useTranslations()
  const queryClient = useQueryClient()
  const key = [...queryKeys.listing(playbookId), visibility]
  const listing = useQuery({ queryKey: key, queryFn: () => getListing(playbookId) })
  const change = useMutation({
    mutationFn: async (listed: boolean): Promise<void> => {
      if (listed) await putListing(playbookId)
      else await deleteListing(playbookId)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.listing(playbookId) })
      void queryClient.invalidateQueries({ queryKey: ['catalog'] })
    },
  })

  const error =
    change.error === null
      ? null
      : ApiError.is(change.error)
        ? change.error
        : normalizeThrown(change.error)
  const listed = listing.data?.listed ?? false
  const shown = change.isPending ? change.variables : listed

  return (
    <section className="flex flex-col gap-4 rounded-large border border-border-default bg-default p-5 shadow-[var(--shadow-resting-medium)] sm:p-6">
      <div className="flex flex-col gap-1">
        <h2 className="m-0 text-title-small">{t('section')}</h2>
        <p className="m-0 text-body-small text-fg-muted">{t('intro')}</p>
      </div>
      {visibility === 'private' ? (
        <p className="m-0 text-body-medium text-fg-muted">{t('needsPublic')}</p>
      ) : (
        <label className="flex items-start gap-2">
          <input
            type="checkbox"
            checked={shown}
            disabled={listing.data === undefined || change.isPending}
            onChange={(event) => change.mutate(event.target.checked)}
            className="mt-1 size-4 shrink-0 accent-[var(--fgColor-accent)]"
          />
          <span className="flex flex-col gap-0.5">
            <span className="text-body-medium">{t('label')}</span>
            <span className="text-body-small text-fg-muted">{t('hint')}</span>
          </span>
        </label>
      )}
      {listed && visibility === 'public' ? (
        <Link
          href={routes.exploreEntry(playbookId)}
          variant="accent"
          className="w-fit text-body-small"
        >
          {t('open')}
        </Link>
      ) : null}
      {error === null ? null : (
        <Flash tone="danger">{translateKey(root, errorCopyKey(error, 'generic'))}</Flash>
      )}
    </section>
  )
}
