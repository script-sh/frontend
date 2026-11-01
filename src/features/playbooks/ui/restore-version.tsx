'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { Button } from '@/shared/ui/button'
import { ConfirmDialog } from '@/shared/ui/confirm-dialog'
import { useRestoreVersion } from '../model/use-restore'

export type RestoreVersionProps = {
  playbookId: string
  versionId: string
  versionNumber: number
  nextNumber: number
}

export function RestoreVersion({
  playbookId,
  versionId,
  versionNumber,
  nextNumber,
}: RestoreVersionProps): ReactNode {
  const t = useTranslations('playbooks.versions')
  const root = useTranslations()
  const [open, setOpen] = useState(false)
  const restore = useRestoreVersion(playbookId)
  const error =
    restore.error === null
      ? null
      : restore.error.code === 'version_unchanged'
        ? t('restoreUnchanged')
        : translateKey(root, errorCopyKey(restore.error, 'generic'))

  return (
    <>
      <Button onClick={() => setOpen(true)}>{t('restore')}</Button>
      <ConfirmDialog
        open={open}
        onOpenChange={(next) => {
          if (!next) restore.reset()
          setOpen(next)
        }}
        title={t('restoreTitle', { number: versionNumber })}
        description={t('restoreBody', { number: versionNumber, next: nextNumber })}
        confirmLabel={t('restoreConfirm', { next: nextNumber })}
        cancelLabel={root('common.cancel')}
        tone="default"
        busy={restore.isPending}
        error={error}
        onConfirm={() => restore.mutate(versionId)}
      />
    </>
  )
}
