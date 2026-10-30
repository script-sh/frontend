'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Field } from '@/shared/ui/field'
import type { SysctlDraft } from '../../model/step-draft'
import { CodeInput } from './text-input'
import type { StepFieldProps } from './types'

export function SysctlFields({
  payload,
  errorFor,
  onPatch,
}: StepFieldProps<SysctlDraft>): ReactNode {
  const t = useTranslations('playbooks.fields')

  return (
    <div className="grid gap-2">
      <div className="grid items-start gap-4 sm:grid-cols-[2fr_1fr]">
        <Field label={t('key')} required error={errorFor('key')}>
          <CodeInput
            value={payload.key}
            placeholder="net.ipv4.ip_forward"
            onChange={(key) => onPatch({ key })}
          />
        </Field>
        <Field label={t('value')} required error={errorFor('value')}>
          <CodeInput
            value={payload.value}
            placeholder="1"
            onChange={(value) => onPatch({ value })}
          />
        </Field>
      </div>
      <p className="-mt-2 m-0 text-body-small text-fg-subtle">{t('sysctlHelp')}</p>
    </div>
  )
}
