'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Field } from '@/shared/ui/field'
import type { AssertDraft } from '../../model/step-draft'
import { CodeInput } from './text-input'
import type { StepFieldProps } from './types'

export function AssertFields({
  payload,
  errorFor,
  onPatch,
}: StepFieldProps<AssertDraft>): ReactNode {
  const t = useTranslations('playbooks.fields')

  return (
    <div className="grid gap-4">
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <Field
          label={t('arch')}
          description={t('archHelp')}
          descriptionBelow
          error={errorFor('arch')}
        >
          <CodeInput
            value={payload.arch}
            placeholder="x86_64"
            onChange={(arch) => onPatch({ arch })}
          />
        </Field>
        <Field
          label={t('commands')}
          description={t('commandsHelp')}
          descriptionBelow
          error={errorFor('commands')}
        >
          <CodeInput
            value={payload.commands}
            placeholder="curl, tar"
            onChange={(commands) => onPatch({ commands })}
          />
        </Field>
      </div>
      <div className="grid items-start gap-4 sm:grid-cols-3">
        <Field
          label={t('minFreeMb')}
          description={t('minFreeHelp')}
          descriptionBelow
          error={errorFor('min_free_mb') ?? errorFor('minFreeMb')}
        >
          <CodeInput
            value={payload.minFreeMb}
            inputMode="numeric"
            placeholder="1024"
            onChange={(minFreeMb) => onPatch({ minFreeMb })}
          />
        </Field>
        <Field label={t('checkPath')} error={errorFor('path')}>
          <CodeInput value={payload.path} onChange={(path) => onPatch({ path })} />
        </Field>
        <Field
          label={t('minMemoryMb')}
          error={errorFor('min_memory_mb') ?? errorFor('minMemoryMb')}
        >
          <CodeInput
            value={payload.minMemoryMb}
            inputMode="numeric"
            placeholder="512"
            onChange={(minMemoryMb) => onPatch({ minMemoryMb })}
          />
        </Field>
      </div>
    </div>
  )
}
