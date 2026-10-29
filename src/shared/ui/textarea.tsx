import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

export type TextareaProps = Omit<ComponentProps<'textarea'>, 'wrap'> & {
  invalid?: boolean
  monospace?: boolean
  minRows?: number
}

const DEFAULT_MIN_ROWS = 6

export function Textarea({
  invalid = false,
  monospace = false,
  minRows = DEFAULT_MIN_ROWS,
  className,
  ...props
}: TextareaProps): ReactNode {
  return (
    <textarea
      rows={minRows}
      aria-invalid={invalid || undefined}
      spellCheck={false}
      autoCapitalize="off"
      autoCorrect="off"
      autoComplete="off"
      className={cn(
        'field-sizing-content w-full resize-y rounded-control border border-border-default px-3 py-2.5',
        'bg-[var(--control-bgColor-rest)] text-body-medium text-fg-default placeholder:text-fg-subtle',
        'shadow-[var(--shadow-resting-small)]',
        'transition-[border-color,box-shadow] duration-[var(--duration-fast)] ease-[var(--easing)]',
        'hover:border-border-neutral-emphasis',
        'focus:outline-none',
        'disabled:cursor-not-allowed disabled:bg-[var(--control-bgColor-disabled)] disabled:text-fg-disabled',
        monospace ? 'font-mono' : null,
        invalid ? 'border-[var(--borderColor-danger-emphasis)]' : null,
        className,
      )}
      {...props}
    />
  )
}
