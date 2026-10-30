'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Field } from '@/shared/ui/field'
import { Textarea } from '@/shared/ui/textarea'
import type { FileDraft } from '../../model/step-draft'
import { CodeInput, PresenceSelect } from './text-input'
import type { StepFieldProps } from './types'

const CONTENT_ROWS = 6

export function FileFields({ payload, errorFor, onPatch }: StepFieldProps<FileDraft>): ReactNode {
  const t = useTranslations('playbooks.fields')

  return (
    <div className="grid gap-4">
      <div className="grid items-start gap-4 sm:grid-cols-[2fr_1fr]">
        <Field label={t('path')} required error={errorFor('path')}>
          <CodeInput
            value={payload.path}
            placeholder="/etc/app/config.ini"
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
      {payload.state === 'present' ? (
        <>
          <Field label={t('content')} description={t('contentHelp')} error={errorFor('content')}>
            <Textarea
              value={payload.content}
              monospace
              minRows={CONTENT_ROWS}
              onChange={(event) => onPatch({ content: event.target.value })}
            />
          </Field>
          <div className="grid items-start gap-4 sm:grid-cols-2">
            <Field
              label={t('mode')}
              description={t('fileModeHelp')}
              descriptionBelow
              error={errorFor('mode')}
            >
              <CodeInput value={payload.mode} onChange={(mode) => onPatch({ mode })} />
            </Field>
            <Field
              label={t('owner')}
              description={t('ownerHelp')}
              descriptionBelow
              error={errorFor('owner')}
            >
              <CodeInput value={payload.owner} onChange={(owner) => onPatch({ owner })} />
            </Field>
          </div>
        </>
      ) : null}
    </div>
  )
}
