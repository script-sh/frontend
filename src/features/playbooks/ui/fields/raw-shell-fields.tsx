'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Field } from '@/shared/ui/field'
import { Textarea } from '@/shared/ui/textarea'
import type { RawShellDraft } from '../../model/step-draft'
import type { StepFieldProps } from './types'

const SCRIPT_ROWS = 8

export function RawShellFields({
  payload,
  errorFor,
  onPatch,
}: StepFieldProps<RawShellDraft>): ReactNode {
  const t = useTranslations('playbooks')

  return (
    <Field
      label={t('fields.script')}
      description={t('editor.rawShellNotice')}
      required
      error={errorFor('script')}
    >
      <Textarea
        value={payload.script}
        monospace
        minRows={SCRIPT_ROWS}
        onChange={(event) => onPatch({ script: event.target.value })}
      />
    </Field>
  )
}
