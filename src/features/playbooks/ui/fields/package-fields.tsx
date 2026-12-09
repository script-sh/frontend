'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Field } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import type { PackageDraft } from '../../model/step-draft'
import type { StepFieldProps } from './types'

export function PackageFields({
  payload,
  errorFor,
  onPatch,
}: StepFieldProps<PackageDraft>): ReactNode {
  const t = useTranslations('playbooks.fields')

  return (
    <div className="grid gap-4">
      <Field label={t('name')} required error={errorFor('name')}>
        <Input
          value={payload.name}
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => onPatch({ name: event.target.value })}
        />
      </Field>
    </div>
  )
}
