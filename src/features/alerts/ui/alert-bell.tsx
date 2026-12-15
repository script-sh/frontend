'use client'

import { useLocale, useTranslations } from 'next-intl'
import { type ReactNode, useEffect, useState } from 'react'
import { routes } from '@/shared/config/routes'
import { formatRelative } from '@/shared/lib/format/date'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/help-tip'
import { IconBell } from '@/shared/ui/icon'
import { Link } from '@/shared/ui/link'
import { episodeKey, readDismissed, visibleAlerts, writeDismissed } from '../model/dismissed'
import { useOpenAlerts } from '../model/use-alerts'

export function AlertBell({ workspaceId }: { workspaceId: string | null }): ReactNode {
  const t = useTranslations('alerts.bell')
  const metrics = useTranslations('alerts.metrics')
  const locale = useLocale()
  const open = useOpenAlerts(workspaceId)
  const [dismissed, setDismissed] = useState<string[]>([])
  useEffect(() => {
    setDismissed(workspaceId === null ? [] : readDismissed(workspaceId, window.localStorage))
  }, [workspaceId])
  const active = (open.data ?? []).filter((alert) => alert.state === 'firing')
  const firing = visibleAlerts(active, dismissed)
  const clear = () => {
    if (workspaceId === null) return
    const next = [...dismissed, ...firing.map(episodeKey)]
    setDismissed(next)
    writeDismissed(workspaceId, next, window.localStorage)
  }
  if (workspaceId === null) return null

  return (
    <Popover>
      <PopoverTrigger
        aria-label={t('label', { count: firing.length })}
        className="relative inline-flex size-8 shrink-0 items-center justify-center rounded-medium text-fg-muted transition-colors duration-[var(--duration-fast)] hover:bg-hover hover:text-fg-default"
      >
        <IconBell size={16} />
        {firing.length === 0 ? null : (
          <span className="-right-0.5 -top-0.5 absolute min-w-4 rounded-full bg-[var(--chart-critical)] px-1 text-center text-[10px] text-[var(--fgColor-onEmphasis)] leading-4 tabular-nums">
            {firing.length}
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent label={t('title')} align="start">
        {firing.length === 0 ? (
          <p className="m-0 px-3 py-4 text-body-small text-fg-muted">{t('none')}</p>
        ) : (
          <>
            <div className="flex items-center justify-between gap-2 px-3 pt-2">
              <span className="text-body-small text-fg-muted">{t('title')}</span>
              <button
                type="button"
                onClick={clear}
                className="cursor-pointer rounded-medium border-0 bg-transparent px-1.5 py-0.5 text-body-small text-accent hover:bg-hover"
              >
                {t('clear')}
              </button>
            </div>
            <ul className="m-0 flex max-h-80 list-none flex-col gap-0.5 overflow-y-auto p-0">
              {firing.map((alert) => (
                <li key={`${alert.rule.id}:${alert.machine_id}`}>
                  <Link
                    href={routes.fleetMachine(alert.machine_id)}
                    variant="plain"
                    className="flex flex-col gap-0.5 rounded-medium px-3 py-2 hover:bg-hover"
                  >
                    <span className="truncate text-body-medium text-weight-semibold">
                      {alert.rule.name}
                    </span>
                    <span className="truncate text-body-small text-fg-muted">
                      {alert.machine_name} · {metrics(alert.rule.metric)} ·{' '}
                      {formatRelative(alert.since, locale)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </PopoverContent>
    </Popover>
  )
}
