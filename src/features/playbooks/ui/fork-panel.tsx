'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type FormEvent, type ReactNode, useId, useState } from 'react'
import { allows, useCurrentWorkspace } from '@/features/workspaces'
import { routes } from '@/shared/config/routes'
import { useRouter } from '@/shared/i18n/navigation'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { Button } from '@/shared/ui/button'
import { Field } from '@/shared/ui/field'
import { Flash } from '@/shared/ui/flash'
import { Input } from '@/shared/ui/input'
import { Select } from '@/shared/ui/select'
import { postFork } from '../api/fork-playbook'
import { forkTitle, parseVersionReference } from '../model/version-reference'

export type ForkSource = { versionId: string; title: string }

export function ForkPanel({
  source,
  onCancel,
}: {
  source: ForkSource | null
  onCancel?(): void
}): ReactNode {
  const t = useTranslations('playbooks.fork')
  const headingId = useId()
  const root = useTranslations()
  const router = useRouter()
  const queryClient = useQueryClient()
  const { workspaces, current } = useCurrentWorkspace()
  const targets = (workspaces ?? []).filter((workspace) => allows(workspace.role, 'edit'))
  const [target, setTarget] = useState<string | null>(null)
  const [reference, setReference] = useState('')
  const [title, setTitle] = useState(source === null ? '' : forkTitle(source.title))
  const chosen =
    targets.find((workspace) => workspace.id === target) ??
    targets.find((workspace) => workspace.id === current?.id) ??
    targets[0]
  const versionId = source?.versionId ?? parseVersionReference(reference)

  const fork = useMutation({
    mutationFn: postFork,
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: ['playbooks'] })
      router.push(routes.playbook(created.id))
    },
  })
  const error =
    fork.error === null ? null : ApiError.is(fork.error) ? fork.error : normalizeThrown(fork.error)
  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    if (versionId === null || chosen === undefined) return
    const named = title.trim()
    fork.mutate({
      version_id: versionId,
      workspace_id: chosen.id,
      ...(named === '' ? {} : { title: named }),
    })
  }

  return (
    <form
      onSubmit={submit}
      aria-labelledby={headingId}
      className="flex flex-col gap-3 rounded-large border border-border-default bg-default p-4"
    >
      <div className="flex flex-col gap-1">
        <span id={headingId} className="text-body-medium text-weight-medium">
          {source === null ? t('fromLinkTitle') : t('title')}
        </span>
        <span className="text-body-small text-fg-muted">
          {source === null ? t('fromLinkIntro') : t('intro')}
        </span>
      </div>
      {source === null ? (
        <Field
          label={t('reference')}
          error={reference.trim() !== '' && versionId === null ? t('badReference') : undefined}
        >
          <Input
            value={reference}
            onChange={(event) => setReference(event.target.value)}
            spellCheck={false}
            autoComplete="off"
            monospace
          />
        </Field>
      ) : null}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label={t('target')}>
          <Select
            size="large"
            value={chosen?.id ?? ''}
            options={targets.map((workspace) => ({
              value: workspace.id,
              label: workspace.kind === 'personal' ? root('workspaces.personal') : workspace.name,
            }))}
            onChange={(event) => setTarget(event.target.value)}
          />
        </Field>
        <Field
          label={t('name')}
          description={source === null ? t('nameHint') : undefined}
          descriptionBelow
        >
          <Input value={title} maxLength={200} onChange={(event) => setTitle(event.target.value)} />
        </Field>
      </div>
      {error === null ? null : (
        <Flash tone="danger">
          {error.code === 'version_not_found'
            ? t('notFound')
            : translateKey(root, errorCopyKey(error, 'generic'))}
        </Flash>
      )}
      <div className="flex gap-2">
        <Button
          type="submit"
          variant="primary"
          loading={fork.isPending}
          disabled={versionId === null || chosen === undefined}
        >
          {t('submit')}
        </Button>
        {onCancel === undefined ? null : (
          <Button variant="invisible" onClick={onCancel}>
            {t('cancel')}
          </Button>
        )}
      </div>
    </form>
  )
}
