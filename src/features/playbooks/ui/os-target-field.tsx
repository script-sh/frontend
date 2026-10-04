'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Field } from '@/shared/ui/field'
import { Select } from '@/shared/ui/select'
import type { OsTargetValue } from '../api/types'
import { OS_TARGET_LABEL, OS_TARGETS } from '../model/os-target'

export type OsTargetFieldProps = {
  value: OsTargetValue | null
  serverValue: string
  error?: string | undefined
  onChange(value: OsTargetValue): void
}

export function OsTargetField({
  value,
  serverValue,
  error,
  onChange,
}: OsTargetFieldProps): ReactNode {
  const t = useTranslations('playbooks.editor')

  return (
    <div className="grid gap-2 sm:max-w-xs">
      <Field label={t('osTargetLabel')} error={error}>
        <Select
          size="large"
          value={value ?? ''}
          options={[
            ...(value === null ? [{ value: '', label: '—' }] : []),
            ...OS_TARGETS.map((target) => ({ value: target, label: OS_TARGET_LABEL[target] })),
          ]}
          onChange={(event) => onChange(event.target.value as OsTargetValue)}
        />
      </Field>
      {value === null ? (
        <p className="text-body-small text-fg-muted">{t('unknownOsTarget', { os: serverValue })}</p>
      ) : null}
    </div>
  )
}
