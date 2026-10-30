'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Field } from '@/shared/ui/field'
import type { DownloadDraft } from '../../model/step-draft'
import { CodeInput } from './text-input'
import type { StepFieldProps } from './types'

export function DownloadFields({
  payload,
  errorFor,
  onPatch,
}: StepFieldProps<DownloadDraft>): ReactNode {
  const t = useTranslations('playbooks.fields')
  const delivery = useTranslations('playbooks.delivery')

  return (
    <div className="grid gap-4">
      <Field
        label={t('url')}
        description={delivery('downloadNeedsFetcher')}
        required
        error={errorFor('url')}
      >
        <CodeInput
          value={payload.url}
          placeholder="https://example.com/app.tar.gz"
          onChange={(url) => onPatch({ url })}
        />
      </Field>
      <Field label={t('path')} required error={errorFor('path')}>
        <CodeInput
          value={payload.path}
          placeholder="/opt/app.tar.gz"
          onChange={(path) => onPatch({ path })}
        />
      </Field>
      <Field label={t('sha256')} description={t('sha256Help')} required error={errorFor('sha256')}>
        <CodeInput value={payload.sha256} onChange={(sha256) => onPatch({ sha256 })} />
      </Field>
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <Field
          label={t('mode')}
          description={t('fileModeHelp')}
          descriptionBelow
          error={errorFor('mode')}
        >
          <CodeInput value={payload.mode} onChange={(mode) => onPatch({ mode })} />
        </Field>
        <Field
          label={t('owner')}
          description={t('ownerHelp')}
          descriptionBelow
          error={errorFor('owner')}
        >
          <CodeInput value={payload.owner} onChange={(owner) => onPatch({ owner })} />
        </Field>
      </div>
    </div>
  )
}
