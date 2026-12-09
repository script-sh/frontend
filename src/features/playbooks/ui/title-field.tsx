'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useId } from 'react'
import { cn } from '@/shared/lib/cn'

export type TitleFieldProps = {
  value: string
  error?: string | undefined
  onChange(value: string): void
}

export function TitleField({ value, error, onChange }: TitleFieldProps): ReactNode {
  const fieldCopy = useTranslations('playbooks.fields')
  const editor = useTranslations('playbooks.editor')
  const errorId = useId()

  return (
    <div className="flex min-w-0 flex-col">
      <input
        value={value}
        aria-label={fieldCopy('title')}
        aria-required="true"
        aria-invalid={error === undefined ? undefined : true}
        aria-describedby={error === undefined ? undefined : errorId}
        placeholder={editor('titlePlaceholder')}
        autoComplete="off"
        onChange={(event) => onChange(event.target.value)}
        className={cn(
          '-mx-2 min-w-0 rounded-medium border border-transparent bg-transparent px-2 py-1 text-title-medium text-fg-default placeholder:text-fg-subtle',
          'transition-colors duration-[var(--duration-fast)] hover:border-border-default focus:border-[var(--borderColor-accent-emphasis)] focus:outline-none',
          error === undefined ? null : 'border-[var(--borderColor-danger-emphasis)]',
        )}
      />
      {error === undefined ? null : (
        <span id={errorId} role="alert" className="text-body-small text-fg-danger">
          {error}
        </span>
      )}
    </div>
  )
}
