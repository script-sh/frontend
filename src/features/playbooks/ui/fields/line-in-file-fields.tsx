'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Field } from '@/shared/ui/field'
import type { LineInFileDraft } from '../../model/step-draft'
import { CodeInput, PresenceSelect } from './text-input'
import type { StepFieldProps } from './types'

export function LineInFileFields({
  payload,
  errorFor,
  onPatch,
}: StepFieldProps<LineInFileDraft>): ReactNode {
  const t = useTranslations('playbooks.fields')

  return (
    <div className="grid gap-4">
      <div className="grid items-start gap-4 sm:grid-cols-[2fr_1fr]">
        <Field label={t('path')} required error={errorFor('path')}>
          <CodeInput
            value={payload.path}
            placeholder="/etc/ssh/sshd_config"
            onChange={(path) => onPatch({ path })}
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
      <Field label={t('line')} description={t('lineHelp')} required error={errorFor('line')}>
        <CodeInput
          value={payload.line}
          placeholder="PermitRootLogin no"
          onChange={(line) => onPatch({ line })}
        />
      </Field>
    </div>
  )
}
