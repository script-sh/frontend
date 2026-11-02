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
  checking: boolean
  actionable?: boolean
  onPublish(): void
  onCheck(): void
  onDiscard(): void
}

export function EditorToolbar({
  mode,
  dirty,
  canDiscard,
  publishing,
  checking,
  actionable = true,
  onPublish,
  onCheck,
  onDiscard,
}: EditorToolbarProps): ReactNode {
  const t = useTranslations('playbooks.editor')
  const [confirmingDiscard, setConfirmingDiscard] = useState(false)

  return (
    <div className="sticky top-[var(--header-height)] z-20 -mx-4 flex flex-wrap items-center gap-3 border-border-muted border-b bg-canvas/80 px-4 py-3 backdrop-blur-xl md:top-0 md:-mx-6 md:px-6">
      <span className="flex-1 text-title-medium">
        {mode === 'create' ? t('newTitle') : t('editTitle')}
      </span>

      {dirty ? <Badge tone="attention">{t('unsaved')}</Badge> : null}

      {canDiscard ? (
        <Button variant="invisible" onClick={() => setConfirmingDiscard(true)}>
          {t('discard')}
        </Button>
      ) : null}

      {actionable ? (
        <>
          <Button loading={checking} onClick={onCheck}>
            {checking ? t('checking') : t('check')}
          </Button>
          <Button variant="primary" loading={publishing} onClick={onPublish}>
            {publishing ? t('publishing') : t('publish')}
          </Button>
        </>
      ) : null}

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
