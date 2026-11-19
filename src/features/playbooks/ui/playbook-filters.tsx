'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { useWorkspaceScope } from '@/features/workspaces'
import { routes } from '@/shared/config/routes'
import { useRouter } from '@/shared/i18n/navigation'
import { cn } from '@/shared/lib/cn'
import { IconClose, IconSearch } from '@/shared/ui/icon'
import type { PlaybookFilter } from '../api/types'
import { isFiltered, normalizeSearch } from '../model/list-filter'
import { tagsQueryOptions } from '../model/queries'

const SEARCH_DELAY_MS = 300

const CHIP =
  'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-body-small transition-colors duration-[var(--duration-fast)]'

export function PlaybookFilters({ filter }: { filter: PlaybookFilter }): ReactNode {
  const t = useTranslations('playbooks.list.search')
  const router = useRouter()
  const tags = useQuery(tagsQueryOptions(useWorkspaceScope()))
  const [typed, setTyped] = useState(filter.q ?? '')
  const pushed = useRef(filter.q)
  const { q, tag } = filter

  useEffect(() => {
    if (q === pushed.current) return
    pushed.current = q
    setTyped(q ?? '')
  }, [q])

  useEffect(() => {
    const next = normalizeSearch(typed)
    if (next === pushed.current) return
    const timer = setTimeout(() => {
      pushed.current = next
      router.replace(routes.playbooks({ q: next, tag }))
    }, SEARCH_DELAY_MS)
    return () => clearTimeout(timer)
  }, [typed, tag, router])

  const items = tags.data?.items ?? []

  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <span className="pointer-events-none absolute top-1/2 left-3 inline-flex -translate-y-1/2 text-fg-subtle">
          <IconSearch />
        </span>
        <input
          type="search"
          value={typed}
          aria-label={t('label')}
          placeholder={t('placeholder')}
          maxLength={100}
          onChange={(event) => setTyped(event.target.value)}
          className="h-[var(--control-large-size)] w-full rounded-control border border-border-default bg-control pr-3 pl-9 text-body-medium text-fg-default shadow-[var(--shadow-resting-small)] outline-none transition-[border-color,box-shadow] duration-[var(--duration-fast)] placeholder:text-fg-subtle focus:border-[var(--borderColor-accent-emphasis)] focus:shadow-[0_0_0_3px_var(--focus-ringColor)]"
        />
      </div>
      {items.length === 0 && !isFiltered(filter) ? null : (
        <div className="flex flex-wrap items-center gap-2">
          {items.length === 0 ? null : (
            <ul aria-label={t('tagsLabel')} className="m-0 flex list-none flex-wrap gap-1.5 p-0">
              {items.map((item) => {
                const active = item.tag === tag
                return (
                  <li key={item.tag}>
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        router.replace(routes.playbooks({ q, tag: active ? undefined : item.tag }))
                      }
                      className={cn(
                        CHIP,
                        active
                          ? 'border-[var(--borderColor-accent-emphasis)] bg-accent-muted text-fg-accent'
                          : 'border-border-default bg-default text-fg-muted hover:border-border-neutral-emphasis hover:text-fg-default',
                      )}
                    >
                      {item.tag}
                      <span className="text-fg-subtle">{item.count}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
          {isFiltered(filter) ? (
            <button
              type="button"
              onClick={() => {
                pushed.current = undefined
                setTyped('')
                router.replace(routes.playbooks())
              }}
              className="inline-flex items-center gap-1 text-body-small text-fg-muted hover:text-fg-default"
            >
              <IconClose />
              {t('clear')}
            </button>
          ) : null}
        </div>
      )}
    </div>
  )
}
