'use client'

import { useTranslations } from 'next-intl'
import { type FormEvent, type ReactNode, useState } from 'react'
import { translateKey } from '@/shared/i18n/translate-key'
import { Field } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { parseQuickAdd, type QuickAddResult } from '../model/quick-add'
import type { StepDraft } from '../model/step-draft'

const MESSAGE_KEY: Record<Exclude<QuickAddResult['kind'], 'step' | 'empty'>, string> = {
  'unknown-keyword': 'quickAddUnknown',
  'wrong-surface': 'quickAddNotHere',
  'missing-value': 'quickAddNeedsValue',
}

export function QuickAddLine({ onAdd }: { onAdd(step: StepDraft): void }): ReactNode {
  const t = useTranslations('playbooks.editor')
  const [line, setLine] = useState('')
  const [messageKey, setMessageKey] = useState<string | null>(null)

  const submit = (event: FormEvent): void => {
    event.preventDefault()
    const result = parseQuickAdd(line)

    if (result.kind === 'empty') return
    if (result.kind === 'step') {
      onAdd(result.step)
      setLine('')
      setMessageKey(null)
      return
    }
    setMessageKey(MESSAGE_KEY[result.kind])
  }

  return (
    <form onSubmit={submit}>
      <Field
        label={t('quickAddLabel')}
        description={t('quickAddHelp')}
        error={messageKey === null ? undefined : translateKey(t, messageKey)}
      >
        <Input
          value={line}
          monospace
          autoComplete="off"
          spellCheck={false}
          placeholder="package nginx"
          onChange={(event) => setLine(event.target.value)}
        />
      </Field>
    </form>
  )
}
