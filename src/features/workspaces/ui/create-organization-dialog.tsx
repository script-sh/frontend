'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { routes } from '@/shared/config/routes'
import { useRouter } from '@/shared/i18n/navigation'
import { translateKey } from '@/shared/i18n/translate-key'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { ConfirmDialog } from '@/shared/ui/confirm-dialog'
import { Field } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { postWorkspace } from '../api/workspaces'
import { workspaceErrorKey } from '../model/error-message'
import { asApiError } from '../model/use-workspace-admin'
import { useCurrentWorkspace } from '../model/use-workspaces'

export function CreateOrganizationDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange(open: boolean): void
}): ReactNode {
  const t = useTranslations('workspaces')
  const root = useTranslations()
  const router = useRouter()
  const queryClient = useQueryClient()
  const { select } = useCurrentWorkspace()
  const [name, setName] = useState('')
  const create = useMutation({
    mutationFn: postWorkspace,
    onSuccess: (created) => {
      select(created.id)
      void queryClient.invalidateQueries({ queryKey: queryKeys.workspaces })
      setName('')
      onOpenChange(false)
      router.push(routes.workspace(created.id))
    },
  })
  const error = asApiError(create.error)

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) create.reset()
        onOpenChange(next)
      }}
      title={t('create.title')}
      description={t('create.body')}
      confirmLabel={t('create.confirm')}
      cancelLabel={root('common.cancel')}
      tone="default"
      busy={create.isPending}
      confirmDisabled={name.trim() === ''}
      error={error === null ? undefined : translateKey(root, workspaceErrorKey(error))}
      onConfirm={() => create.mutate(name.trim())}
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
