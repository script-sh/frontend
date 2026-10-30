'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Field } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { Select } from '@/shared/ui/select'
import type { DirectoryDraft } from '../../model/step-draft'
import type { StepFieldProps } from './types'

export function DirectoryFields({
  payload,
  errorFor,
  onPatch,
}: StepFieldProps<DirectoryDraft>): ReactNode {
  const t = useTranslations('playbooks.fields')

  return (
    <div className="grid gap-4">
      <Field label={t('path')} required error={errorFor('path')}>
        <Input
          value={payload.path}
          monospace
          placeholder="/etc/app"
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => onPatch({ path: event.target.value })}
        />
      </Field>
      <div className="grid items-start gap-4 sm:grid-cols-3">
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
        <Field
          label={t('mode')}
          description={t('modeHelp')}
          descriptionBelow
          error={errorFor('mode')}
        >
          <Input
            value={payload.mode}
            inputMode="numeric"
            autoComplete="off"
            spellCheck={false}
            onChange={(event) => onPatch({ mode: event.target.value })}
          />
        </Field>
        <Field
          label={t('owner')}
          description={t('ownerHelp')}
          descriptionBelow
          error={errorFor('owner')}
        >
          <Input
            value={payload.owner}
            autoComplete="off"
            spellCheck={false}
            onChange={(event) => onPatch({ owner: event.target.value })}
          />
        </Field>
      </div>
    </div>
  )
}
