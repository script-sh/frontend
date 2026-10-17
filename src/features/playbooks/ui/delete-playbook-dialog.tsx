'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { ConfirmDialog } from '@/shared/ui/confirm-dialog'
import { Field } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'

export type DeletePlaybookDialogProps = {
  open: boolean
  title: string
  busy: boolean
  error?: string | undefined
  onOpenChange(open: boolean): void
  onConfirm(confirmTitle: string): void
}

export function DeletePlaybookDialog({
  open,
  title,
  busy,
  error,
  onOpenChange,
  onConfirm,
}: DeletePlaybookDialogProps): ReactNode {
  const t = useTranslations('playbooks.delete')
  const common = useTranslations('common')
  const [typed, setTyped] = useState('')

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setTyped('')
        onOpenChange(next)
      }}
      title={t('title')}
      description={t('body')}
      confirmLabel={t('confirm')}
      cancelLabel={common('cancel')}
      tone="danger"
      busy={busy}
      confirmDisabled={typed.trim() !== title}
      onConfirm={() => onConfirm(typed.trim())}
    >
      <Field label={t('typeTitle')} error={error}>
        <Input
          value={typed}
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => setTyped(event.target.value)}
        />
      </Field>
    </ConfirmDialog>
  )
}
