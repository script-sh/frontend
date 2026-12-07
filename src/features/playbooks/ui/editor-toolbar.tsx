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
  title?: ReactNode
  details?: ReactNode
  status?: ReactNode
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
  title,
  details,
  status,
  onPublish,
  onCheck,
  onDiscard,
}: EditorToolbarProps): ReactNode {
  const t = useTranslations('playbooks.editor')
  const [confirmingDiscard, setConfirmingDiscard] = useState(false)

  return (
    <div className="sticky top-[var(--header-height)] z-20 -mx-6 flex flex-col gap-2 border-border-muted border-b bg-canvas/85 px-6 pt-4 pb-3 backdrop-blur-xl md:top-0">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          {title ?? (
            <span className="text-title-medium">
              {mode === 'create' ? t('newTitle') : t('editTitle')}
            </span>
          )}
        </div>

        {status}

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
      </div>

      {details === undefined && !dirty ? null : (
        <div className="flex min-h-7 flex-wrap items-center gap-3">
          {details}
          {dirty ? (
            <span className="ml-auto">
              <Badge tone="attention">{t('unsaved')}</Badge>
            </span>
          ) : null}
        </div>
      )}

      <ConfirmDialog
        open={confirmingDiscard}
        onOpenChange={setConfirmingDiscard}
        title={t('discardConfirm.title')}
        description={mode === 'create' ? t('discardConfirm.bodyCreate') : t('discardConfirm.body')}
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
