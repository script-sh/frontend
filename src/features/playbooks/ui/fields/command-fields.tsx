'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Button } from '@/shared/ui/button'
import { Field } from '@/shared/ui/field'
import { IconPlus, IconTrash } from '@/shared/ui/icon'
import { Input } from '@/shared/ui/input'
import type { CommandDraft } from '../../model/step-draft'

export type CommandFieldsProps = {
  payload: CommandDraft
  errorFor(field: string, argvIndex?: number): string | undefined
  onArgvValue(argvKey: string, value: string): void
  onAddArgv(): void
  onRemoveArgv(argvKey: string): void
}

export function CommandFields({
  payload,
  errorFor,
  onArgvValue,
  onAddArgv,
  onRemoveArgv,
}: CommandFieldsProps): ReactNode {
  const t = useTranslations('playbooks.fields')
  const [program, ...rest] = payload.argv

  return (
    <div className="grid gap-4">
      {program === undefined ? null : (
        <Field label={t('program')} required error={errorFor('argv', 0)}>
          <Input
            value={program.value}
            monospace
            autoComplete="off"
            spellCheck={false}
            onChange={(event) => onArgvValue(program.key, event.target.value)}
          />
        </Field>
      )}
      {rest.map((argument, offset) => (
        <Field
          key={argument.key}
          label={t('argument', { position: offset + 1 })}
          description={offset === 0 ? t('emptyArgumentHelp') : undefined}
          error={errorFor('argv', offset + 1)}
        >
          <Input
            value={argument.value}
            autoComplete="off"
            spellCheck={false}
            onChange={(event) => onArgvValue(argument.key, event.target.value)}
            trailingAction={
              <Button
                variant="invisible"
                size="small"
                aria-label={t('removeArgument', { position: offset + 1 })}
                onClick={() => onRemoveArgv(argument.key)}
              >
                <IconTrash />
              </Button>
            }
          />
        </Field>
      ))}
      <div>
        <Button variant="invisible" size="small" leadingIcon={<IconPlus />} onClick={onAddArgv}>
          {t('addArgument')}
        </Button>
      </div>
    </div>
  )
}
