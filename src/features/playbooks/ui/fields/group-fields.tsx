'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Field } from '@/shared/ui/field'
import type { GroupDraft } from '../../model/step-draft'
import { CodeInput, PresenceSelect } from './text-input'
import type { StepFieldProps } from './types'

export function GroupFields({ payload, errorFor, onPatch }: StepFieldProps<GroupDraft>): ReactNode {
  const t = useTranslations('playbooks.fields')

  return (
    <div className="grid gap-4">
      <div className="grid items-start gap-4 sm:grid-cols-[2fr_1fr]">
        <Field label={t('groupName')} required error={errorFor('name')}>
          <CodeInput
            value={payload.name}
            placeholder="deploy"
            onChange={(name) => onPatch({ name })}
          />
        </Field>
        <Field label={t('state')}>
          <PresenceSelect
            value={payload.state}
            presentLabel={t('statePresent')}
            absentLabel={t('stateAbsent')}
            onChange={(state) => onPatch({ state })}
          />
        </Field>
      </div>
      {payload.state === 'present' ? (
        <label className="flex items-start gap-2">
          <input
            type="checkbox"
            checked={payload.system}
            onChange={(event) => onPatch({ system: event.target.checked })}
            className="mt-1 size-4 shrink-0 accent-[var(--fgColor-accent)]"
          />
          <span className="text-body-medium">{t('system')}</span>
        </label>
      ) : null}
    </div>
  )
}
