'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Field } from '@/shared/ui/field'
import { Select } from '@/shared/ui/select'
import type { ServiceDraft, ServiceEnabledDraft, ServiceStateDraft } from '../../model/step-draft'
import { CodeInput } from './text-input'
import type { StepFieldProps } from './types'

const STATES: readonly ServiceStateDraft[] = ['', 'started', 'stopped']
const ENABLED: readonly ServiceEnabledDraft[] = ['', 'enabled', 'disabled']

export function ServiceFields({
  payload,
  errorFor,
  onPatch,
}: StepFieldProps<ServiceDraft>): ReactNode {
  const t = useTranslations('playbooks.fields')

  return (
    <div className="grid items-start gap-4 sm:grid-cols-3">
      <Field label={t('serviceName')} required error={errorFor('name')}>
        <CodeInput
          value={payload.name}
          placeholder="nginx"
          onChange={(name) => onPatch({ name })}
        />
      </Field>
      <Field label={t('serviceState')} error={errorFor('state')}>
        <Select
          size="large"
          value={payload.state}
          options={[
            { value: '', label: t('serviceStateKeep') },
            { value: 'started', label: t('serviceStarted') },
            { value: 'stopped', label: t('serviceStopped') },
          ]}
          onChange={(event) =>
            onPatch({ state: STATES.find((state) => state === event.target.value) ?? '' })
          }
        />
      </Field>
      <Field label={t('serviceEnabled')} error={errorFor('enabled')}>
        <Select
          size="large"
          value={payload.enabled}
          options={[
            { value: '', label: t('serviceEnabledKeep') },
            { value: 'enabled', label: t('serviceEnable') },
            { value: 'disabled', label: t('serviceDisable') },
          ]}
          onChange={(event) =>
            onPatch({ enabled: ENABLED.find((enabled) => enabled === event.target.value) ?? '' })
          }
        />
      </Field>
    </div>
  )
}
