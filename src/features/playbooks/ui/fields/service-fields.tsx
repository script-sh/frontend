'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Field } from '@/shared/ui/field'
import { Segmented } from '@/shared/ui/segmented'
import type { ServiceDraft, ServiceEnabledDraft, ServiceStateDraft } from '../../model/step-draft'
import { CodeInput } from './text-input'
import type { StepFieldProps } from './types'

function ChoiceRow<T extends string>({
  label,
  value,
  options,
  error,
  onChange,
}: {
  label: string
  value: T
  options: ReadonlyArray<{ value: T; label: string }>
  error: string | undefined
  onChange(value: T): void
}): ReactNode {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-3">
        <span className="w-28 text-body-medium text-weight-medium text-fg-default">{label}</span>
        <Segmented label={label} value={value} options={options} onChange={onChange} />
      </div>
      {error === undefined ? null : (
        <p role="alert" className="m-0 text-body-small text-fg-danger">
          {error}
        </p>
      )}
    </div>
  )
}

export function ServiceFields({
  payload,
  errorFor,
  onPatch,
}: StepFieldProps<ServiceDraft>): ReactNode {
  const t = useTranslations('playbooks.fields')

  return (
    <div className="flex flex-col gap-4">
      <Field label={t('serviceName')} required error={errorFor('name')}>
        <CodeInput
          value={payload.name}
          placeholder="nginx"
          onChange={(name) => onPatch({ name })}
        />
      </Field>
      <ChoiceRow<ServiceStateDraft>
        label={t('serviceState')}
        value={payload.state}
        error={errorFor('state')}
        options={[
          { value: '', label: t('serviceStateKeep') },
          { value: 'started', label: t('serviceStarted') },
          { value: 'stopped', label: t('serviceStopped') },
        ]}
        onChange={(state) => onPatch({ state })}
      />
      <ChoiceRow<ServiceEnabledDraft>
        label={t('serviceEnabled')}
        value={payload.enabled}
        error={errorFor('enabled')}
        options={[
          { value: '', label: t('serviceEnabledKeep') },
          { value: 'enabled', label: t('serviceEnable') },
          { value: 'disabled', label: t('serviceDisable') },
        ]}
        onChange={(enabled) => onPatch({ enabled })}
      />
    </div>
  )
}
