'use client'

import { type ReactNode, useId } from 'react'
import { cn } from '@/shared/lib/cn'

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: ReadonlyArray<{ value: T; label: string }>
  onChange(next: T): void
}): ReactNode {
  const name = useId()
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="inline-flex w-fit rounded-medium border border-border-default bg-muted p-0.5"
    >
      {options.map((option) => (
        <label
          key={option.value}
          className={cn(
            'cursor-pointer rounded-small px-3 py-1 text-body-small text-weight-medium transition-colors duration-[var(--duration-fast)]',
            'has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2',
            'has-[:focus-visible]:outline-[var(--focus-outlineColor)]',
            value === option.value
              ? 'bg-default text-fg-default shadow-[var(--shadow-resting-small)]'
              : 'text-fg-muted hover:text-fg-default',
          )}
        >
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
            className="sr-only"
          />
          {option.label}
        </label>
      ))}
    </div>
  )
}
