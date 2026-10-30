'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Field } from '@/shared/ui/field'
import type { CronDraft } from '../../model/step-draft'
import { CodeInput, PresenceSelect } from './text-input'
import type { StepFieldProps } from './types'

export function CronFields({ payload, errorFor, onPatch }: StepFieldProps<CronDraft>): ReactNode {
  const t = useTranslations('playbooks.fields')

  return (
    <div className="grid gap-4">
      <div className="grid items-start gap-4 sm:grid-cols-[2fr_1fr]">
        <Field
          label={t('cronName')}
          description={t('cronNameHelp')}
          descriptionBelow
          required
          error={errorFor('name')}
        >
          <CodeInput
            value={payload.name}
            placeholder="backup"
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
      <div className="grid items-start gap-4 sm:grid-cols-[2fr_1fr]">
        <Field
          label={t('schedule')}
          description={t('scheduleHelp')}
          descriptionBelow
          required
          error={errorFor('schedule')}
        >
          <CodeInput
            value={payload.schedule}
            placeholder="0 3 * * *"
            onChange={(schedule) => onPatch({ schedule })}
          />
        </Field>
        <Field label={t('cronUser')} error={errorFor('user')}>
          <CodeInput value={payload.user} onChange={(user) => onPatch({ user })} />
        </Field>
      </div>
      <Field
        label={t('cronCommand')}
        description={t('cronCommandHelp')}
        required
        error={errorFor('command')}
      >
        <CodeInput
          value={payload.command}
          placeholder="/usr/local/bin/backup"
          onChange={(command) => onPatch({ command })}
        />
      </Field>
    </div>
  )
}
