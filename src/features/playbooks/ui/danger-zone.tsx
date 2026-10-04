'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { Button } from '@/shared/ui/button'
import { Panel, PanelHeader, PanelRow } from '@/shared/ui/panel'
import { DeletePlaybookDialog } from './delete-playbook-dialog'

export type DangerZoneProps = {
  title: string
  deleting: boolean
  error?: string | undefined
  onDelete(confirmTitle: string): void
}

export function DangerZone({ title, deleting, error, onDelete }: DangerZoneProps): ReactNode {
  const t = useTranslations('playbooks.delete')
  const [open, setOpen] = useState(false)

  return (
    <Panel
      tone="danger"
      className="overflow-hidden border border-[var(--borderColor-danger-muted)]"
    >
      <PanelHeader title={t('zone')} description={t('body')} />
      <PanelRow>
        <Button variant="danger" onClick={() => setOpen(true)}>
          {t('action')}
        </Button>
      </PanelRow>
      <DeletePlaybookDialog
        open={open}
        title={title}
        busy={deleting}
        error={error}
        onOpenChange={setOpen}
        onConfirm={onDelete}
      />
    </Panel>
  )
}
