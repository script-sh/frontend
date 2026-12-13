'use client'

import { useMutation } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { Button } from '@/shared/ui/button'
import { Dialog } from '@/shared/ui/dialog'
import { Field } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { Select } from '@/shared/ui/select'
import { type Assignment, putAssignment, TRANSCRIBING_KINDS } from '../api/assignments'
import type { Provider } from '../api/providers'
import { transcriptionRequest } from '../model/assignment-request'
import { MAX_MODEL } from '../model/provider-request'
import { useAiPermissionError } from './use-ai-permission-error'

export function DictationDialog({
  open,
  onOpenChange,
  workspaceId,
  providers,
  assignment,
  refresh,
}: {
  open: boolean
  onOpenChange(open: boolean): void
  workspaceId: string
  providers: readonly Provider[]
  assignment: Assignment | undefined
  refresh: () => void
}): ReactNode {
  const t = useTranslations('aiSettings.dictation')
  const common = useTranslations('common')
  const root = useTranslations()
  const refreshAccess = useAiPermissionError()
  const eligible = providers.filter(
    (provider) => !provider.disabled && TRANSCRIBING_KINDS.includes(provider.kind),
  )
  const [providerId, setProviderId] = useState(assignment?.provider_id ?? eligible[0]?.id ?? '')
  const [model, setModel] = useState(assignment?.model ?? '')
  const [price, setPrice] = useState(assignment?.usd_per_minute ?? '')
  const chosen = eligible.some((provider) => provider.id === providerId)
    ? providerId
    : (eligible[0]?.id ?? '')
  const request = transcriptionRequest(chosen, model, price)
  const save = useMutation({
    mutationFn: () => {
      if (request === null) throw new Error('incomplete')
      return putAssignment(workspaceId, 'transcribe', request)
    },
    onSuccess: () => onOpenChange(false),
    onError: refreshAccess,
    onSettled: refresh,
  })
  const error =
    save.error === null ? null : ApiError.is(save.error) ? save.error : normalizeThrown(save.error)

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('title')}
      closeLabel={common('close')}
      footer={
        <>
          <Button onClick={() => onOpenChange(false)}>{common('cancel')}</Button>
          <Button
            variant="primary"
            disabled={request === null}
            loading={save.isPending}
            onClick={() => save.mutate()}
          >
            {t('save')}
          </Button>
        </>
      }
    >
      {eligible.length === 0 ? (
        <p className="m-0 text-body-medium text-fg-muted">{t('needsKey')}</p>
      ) : (
        <div className="flex flex-col gap-4">
          {eligible.length > 1 ? (
            <Field label={t('provider')}>
              <Select
                value={chosen}
                options={eligible.map((provider) => ({ value: provider.id, label: provider.name }))}
                onChange={(event) => setProviderId(event.target.value)}
              />
            </Field>
          ) : null}
          <Field label={t('model')}>
            <Input
              value={model}
              maxLength={MAX_MODEL}
              placeholder="gpt-4o-mini-transcribe"
              monospace
              autoComplete="off"
              spellCheck={false}
              onChange={(event) => setModel(event.target.value)}
            />
          </Field>
          <Field label={t('price')}>
            <Input
              inputMode="decimal"
              value={price}
              autoComplete="off"
              onChange={(event) => setPrice(event.target.value)}
            />
          </Field>
          <p className="m-0 text-body-small text-fg-muted">{t('privacy')}</p>
          {error === null ? null : (
            <span className="text-body-small text-fg-danger">
              {error.code === 'ai_test_failed'
                ? error.message
                : translateKey(root, errorCopyKey(error, 'generic'))}
            </span>
          )}
        </div>
      )}
    </Dialog>
  )
}
