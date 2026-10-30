'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Field } from '@/shared/ui/field'
import { Textarea } from '@/shared/ui/textarea'
import type { TemplateDraft } from '../../model/step-draft'
import { CodeInput } from './text-input'
import type { StepFieldProps } from './types'

const CONTENT_ROWS = 6

export function TemplateFields({
  payload,
  errorFor,
  onPatch,
}: StepFieldProps<TemplateDraft>): ReactNode {
  const t = useTranslations('playbooks.fields')

  return (
    <div className="grid gap-4">
      <Field label={t('path')} required error={errorFor('path')}>
        <CodeInput
          value={payload.path}
          placeholder="/etc/app/.env"
          onChange={(path) => onPatch({ path })}
        />
      </Field>
      <Field label={t('content')} description={t('templateHelp')} error={errorFor('content')}>
        <Textarea
          value={payload.content}
          monospace
          minRows={CONTENT_ROWS}
          onChange={(event) => onPatch({ content: event.target.value })}
        />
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
