'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { allows, useCurrentWorkspace } from '@/features/workspaces'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { Button } from '@/shared/ui/button'
import { Field } from '@/shared/ui/field'
import { Flash } from '@/shared/ui/flash'
import { Select } from '@/shared/ui/select'
import { postPlaybookMove } from '../api/move-playbook'

export function MoveSection({
  playbookId,
  workspaceId,
}: {
  playbookId: string
  workspaceId: string
}): ReactNode {
  const t = useTranslations('workspaces')
  const root = useTranslations()
  const queryClient = useQueryClient()
  const { workspaces } = useCurrentWorkspace()
  const targets = (workspaces ?? []).filter(
    (workspace) => workspace.id !== workspaceId && allows(workspace.role, 'edit'),
  )
  const [target, setTarget] = useState('')
  const chosen = targets.find((workspace) => workspace.id === target) ?? targets[0]
  const move = useMutation({
    mutationFn: (destination: string) => postPlaybookMove(playbookId, destination),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.playbook(playbookId) })
      void queryClient.invalidateQueries({ queryKey: ['playbooks'] })
    },
  })
  const label = (kind: string, name: string): string => (kind === 'personal' ? t('personal') : name)
  const error =
    move.error === null ? null : ApiError.is(move.error) ? move.error : normalizeThrown(move.error)

  return (
    <section className="flex flex-col gap-4 rounded-large border border-border-default bg-default p-5 shadow-[var(--shadow-resting-medium)] sm:p-6">
      <div className="flex flex-col gap-1">
        <h2 className="m-0 text-title-small">{t('move.section')}</h2>
        <p className="m-0 text-body-small text-fg-muted">{t('move.intro')}</p>
      </div>
      {chosen === undefined ? (
        <p className="m-0 text-body-small text-fg-subtle">{t('move.none')}</p>
      ) : (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
          <div className="min-w-0 flex-1">
            <Field label={t('move.target')}>
              <Select
                size="large"
                value={chosen.id}
                options={targets.map((workspace) => ({
                  value: workspace.id,
                  label: label(workspace.kind, workspace.name),
                }))}
                onChange={(event) => setTarget(event.target.value)}
              />
            </Field>
          </div>
          <div>
            <span aria-hidden="true" className="invisible mb-1.5 hidden text-body-medium sm:block">
              {t('move.submit')}
            </span>
            <Button size="large" loading={move.isPending} onClick={() => move.mutate(chosen.id)}>
              {t('move.submit')}
            </Button>
          </div>
        </div>
      )}
      {move.isSuccess ? (
        <Flash tone="success">
          {t('move.moved', {
            name: label(
              targets.find((workspace) => workspace.id === move.variables)?.kind ?? '',
              targets.find((workspace) => workspace.id === move.variables)?.name ?? '',
            ),
          })}
        </Flash>
      ) : null}
      {error === null ? null : (
        <Flash tone="danger">{translateKey(root, errorCopyKey(error, 'generic'))}</Flash>
      )}
    </section>
  )
}
