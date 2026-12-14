'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Field } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import type { PackageDraft, PackageStateDraft } from '../../model/step-draft'
import { ChoiceRow } from './choice-row'
import type { StepFieldProps } from './types'

const STATES: readonly PackageStateDraft[] = ['present', 'latest', 'absent', 'purged']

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
      <ChoiceRow<PackageStateDraft>
        label={t('packageState')}
        value={payload.state}
        error={errorFor('state')}
        options={STATES.map((value) => ({ value, label: t(`packageState_${value}`) }))}
        onChange={(state) => onPatch({ state, ...(state === 'present' ? {} : { version: '' }) })}
      />
      {payload.state === 'present' ? (
        <Field label={t('packageVersion')} error={errorFor('version')}>
          <Input
            value={payload.version}
            autoComplete="off"
            spellCheck={false}
            placeholder={t('packageVersionPlaceholder')}
            onChange={(event) => onPatch({ version: event.target.value.trim() })}
          />
        </Field>
      ) : null}
    </div>
  )
}
