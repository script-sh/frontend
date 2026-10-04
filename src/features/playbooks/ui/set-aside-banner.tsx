'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { Button } from '@/shared/ui/button'
import { ConfirmDialog } from '@/shared/ui/confirm-dialog'
import { Flash } from '@/shared/ui/flash'

export type SetAsideBannerProps = {
  baseVersionNumber: number | null
  currentVersionNumber: number | null
  serverMoved: boolean
  memoryOnly: boolean
  confirmBeforeRestore: boolean
  onRestore(): void
  onDiscard(): void
}

export function SetAsideBanner({
  baseVersionNumber,
  currentVersionNumber,
  serverMoved,
  memoryOnly,
  confirmBeforeRestore,
  onRestore,
  onDiscard,
}: SetAsideBannerProps): ReactNode {
  const t = useTranslations('playbooks.draft')
  const common = useTranslations('common')
  const region = useRef<HTMLDivElement>(null)
  const [asking, setAsking] = useState<'restore' | 'discard' | null>(null)

  useEffect(() => {
    if (serverMoved) region.current?.focus()
  }, [serverMoved])

  return (
    <div ref={region} tabIndex={-1} aria-live="polite" className="outline-none">
      <Flash tone="warning" title={t('setAside.title')}>
        <p>{t('setAside.body', { base: baseVersionNumber ?? '—' })}</p>
        {serverMoved ? (
          <p className="mt-1">{t('serverMoved', { current: currentVersionNumber ?? '—' })}</p>
        ) : null}
        {memoryOnly ? <p className="mt-1">{t('setAside.memoryOnly')}</p> : null}
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            size="small"
            onClick={() => (confirmBeforeRestore ? setAsking('restore') : onRestore())}
          >
            {t('setAside.restore')}
          </Button>
          <Button variant="invisible" size="small" onClick={() => setAsking('discard')}>
            {t('setAside.discard')}
          </Button>
        </div>
      </Flash>
      <ConfirmDialog
        open={asking !== null}
        onOpenChange={(open) => {
          if (!open) setAsking(null)
        }}
        title={asking === 'discard' ? t('setAside.discard') : t('setAside.restore')}
        description={
          asking === 'discard'
            ? t('setAside.body', { base: baseVersionNumber ?? '—' })
            : t('setAside.replaceConfirm')
        }
        confirmLabel={asking === 'discard' ? t('setAside.discard') : t('setAside.restore')}
        cancelLabel={common('cancel')}
        tone={asking === 'discard' ? 'danger' : 'default'}
        onConfirm={() => {
          if (asking === 'discard') onDiscard()
          else onRestore()
          setAsking(null)
        }}
      />
    </div>
  )
}
