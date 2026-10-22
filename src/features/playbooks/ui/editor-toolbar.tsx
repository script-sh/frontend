'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { ConfirmDialog } from '@/shared/ui/confirm-dialog'

export type EditorToolbarProps = {
  mode: 'create' | 'edit'
  dirty: boolean
  canDiscard: boolean
  publishing: boolean
  onPublish(): void
  onDiscard(): void
}

export function EditorToolbar({
  mode,
  dirty,
  canDiscard,
  publishing,
  onPublish,
  onDiscard,
}: EditorToolbarProps): ReactNode {
  const t = useTranslations('playbooks.editor')
  const [confirmingDiscard, setConfirmingDiscard] = useState(false)

  return (
    <div className="sticky top-0 z-20 flex flex-wrap items-center gap-3 border-border-muted border-b bg-default py-3">
      {mode === 'create' ? (
        <span className="flex-1 text-title-medium">{t('newTitle')}</span>
      ) : (
        <span className="flex-1" />
      )}

      {dirty ? <Badge tone="attention">{t('unsaved')}</Badge> : null}

      {canDiscard ? (
        <Button variant="invisible" onClick={() => setConfirmingDiscard(true)}>
          {t('discard')}
        </Button>
      ) : null}

      <Button variant="primary" loading={publishing} onClick={onPublish}>
        {publishing ? t('publishing') : t('publish')}
      </Button>

      <ConfirmDialog
        open={confirmingDiscard}
        onOpenChange={setConfirmingDiscard}
        title={t('discardConfirm.title')}
        description={t('discardConfirm.body')}
        confirmLabel={t('discardConfirm.confirm')}
        cancelLabel={t('discardConfirm.cancel')}
        tone="danger"
        onConfirm={() => {
          onDiscard()
          setConfirmingDiscard(false)
        }}
      />
    </div>
  )
}
