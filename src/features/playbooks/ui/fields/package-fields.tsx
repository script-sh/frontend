'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Field } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { Select } from '@/shared/ui/select'
import type { PackageDraft } from '../../model/step-draft'
import type { StepFieldProps } from './types'

export function PackageFields({
  payload,
  errorFor,
  onPatch,
}: StepFieldProps<PackageDraft>): ReactNode {
  const t = useTranslations('playbooks.fields')

  return (
    <div className="grid items-end gap-4 sm:grid-cols-[2fr_1fr]">
      <Field label={t('name')} required error={errorFor('name')}>
        <Input
          value={payload.name}
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => onPatch({ name: event.target.value })}
        />
      </Field>
      <Field label={t('state')}>
        <Select
          size="large"
          value={payload.state}
          options={[
            { value: 'present', label: t('statePresent') },
            { value: 'absent', label: t('stateAbsent') },
          ]}
          onChange={(event) =>
            onPatch({ state: event.target.value === 'absent' ? 'absent' : 'present' })
          }
        />
      </Field>
    </div>
  )
}
