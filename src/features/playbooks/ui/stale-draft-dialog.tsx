'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { ConfirmDialog } from '@/shared/ui/confirm-dialog'

export type StaleDraftDialogProps = {
  baseVersionNumber: number | null
  currentVersionNumber: number | null
  onRestore(): void
  onKeep(): void
}

export function StaleDraftDialog({
  baseVersionNumber,
  currentVersionNumber,
  onRestore,
  onKeep,
}: StaleDraftDialogProps): ReactNode {
  const t = useTranslations('playbooks.draft.stale')

  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => {
        if (!open) onKeep()
      }}
      title={t('title')}
      description={t('body', {
        base: baseVersionNumber ?? '—',
        current: currentVersionNumber ?? '—',
      })}
      confirmLabel={t('restore')}
      cancelLabel={t('keep', { current: currentVersionNumber ?? '—' })}
      tone="default"
      onConfirm={onRestore}
    />
  )
}
