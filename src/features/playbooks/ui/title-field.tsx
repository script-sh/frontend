'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Field } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'

export type TitleFieldProps = {
  value: string
  error?: string | undefined
  onChange(value: string): void
}

export function TitleField({ value, error, onChange }: TitleFieldProps): ReactNode {
  const t = useTranslations('playbooks.editor')

  return (
    <Field label={t('titleLabel')} required error={error}>
      <Input
        value={value}
        size="large"
        autoComplete="off"
        onChange={(event) => onChange(event.target.value)}
      />
    </Field>
  )
}
