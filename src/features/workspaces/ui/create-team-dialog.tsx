'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { routes } from '@/shared/config/routes'
import { useRouter } from '@/shared/i18n/navigation'
import { translateKey } from '@/shared/i18n/translate-key'
import { ConfirmDialog } from '@/shared/ui/confirm-dialog'
import { Field } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { workspaceErrorKey } from '../model/error-message'
import { useCreateTeam } from '../model/use-create-team'

export function CreateTeamDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange(open: boolean): void
}): ReactNode {
  const t = useTranslations('workspaces')
  const root = useTranslations()
  const router = useRouter()
  const [name, setName] = useState('')
  const team = useCreateTeam((created) => {
    setName('')
    onOpenChange(false)
    router.push(routes.workspace(created.id))
  })

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) team.reset()
        onOpenChange(next)
      }}
      title={t('create.title')}
      description={t('create.body')}
      confirmLabel={t('create.confirm')}
      cancelLabel={root('common.cancel')}
      tone="default"
      busy={team.pending}
      confirmDisabled={name.trim() === ''}
      error={team.error === null ? undefined : translateKey(root, workspaceErrorKey(team.error))}
      onConfirm={() => team.create(name.trim())}
    >
      <Field label={t('create.name')}>
        <Input
          value={name}
          maxLength={64}
          autoComplete="off"
          placeholder={t('create.placeholder')}
          onChange={(event) => setName(event.target.value)}
        />
      </Field>
    </ConfirmDialog>
  )
}
