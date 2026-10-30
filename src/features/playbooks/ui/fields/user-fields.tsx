'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Field } from '@/shared/ui/field'
import type { UserDraft } from '../../model/step-draft'
import { CodeInput, PresenceSelect } from './text-input'
import type { StepFieldProps } from './types'

export function UserFields({ payload, errorFor, onPatch }: StepFieldProps<UserDraft>): ReactNode {
  const t = useTranslations('playbooks.fields')

  return (
    <div className="grid gap-4">
      <div className="grid items-start gap-4 sm:grid-cols-[2fr_1fr]">
        <Field label={t('userName')} required error={errorFor('name')}>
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
        <>
          <label className="flex items-start gap-2">
            <input
              type="checkbox"
              checked={payload.system}
              onChange={(event) => onPatch({ system: event.target.checked })}
              className="mt-1 size-4 shrink-0 accent-[var(--fgColor-accent)]"
            />
            <span className="flex flex-col gap-0.5">
              <span className="text-body-medium">{t('system')}</span>
              <span className="text-body-small text-fg-muted">{t('systemHelp')}</span>
            </span>
          </label>
          <div className="grid items-start gap-4 sm:grid-cols-2">
            <Field label={t('shell')} error={errorFor('shell')}>
              <CodeInput
                value={payload.shell}
                placeholder="/bin/bash"
                onChange={(shell) => onPatch({ shell })}
              />
            </Field>
            <Field label={t('home')} error={errorFor('home')}>
              <CodeInput
                value={payload.home}
                placeholder="/home/deploy"
                onChange={(home) => onPatch({ home })}
              />
            </Field>
          </div>
          <p className="-mt-2 m-0 text-body-small text-fg-subtle">{t('userShellAlpine')}</p>
          <Field label={t('groups')} description={t('groupsHelp')} error={errorFor('groups')}>
            <CodeInput
              value={payload.groups}
              placeholder="sudo, docker"
              onChange={(groups) => onPatch({ groups })}
            />
          </Field>
        </>
      ) : null}
    </div>
  )
}
