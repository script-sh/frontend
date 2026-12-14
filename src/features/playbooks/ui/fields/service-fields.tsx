'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Field } from '@/shared/ui/field'
import type { ServiceDraft, ServiceEnabledDraft, ServiceStateDraft } from '../../model/step-draft'
import { ChoiceRow } from './choice-row'
import { CodeInput } from './text-input'
import type { StepFieldProps } from './types'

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
          { value: 'restarted', label: t('serviceRestarted') },
          { value: 'reloaded', label: t('serviceReloaded') },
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
