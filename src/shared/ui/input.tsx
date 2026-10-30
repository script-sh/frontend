import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

export type InputProps = Omit<ComponentProps<'input'>, 'size'> & {
  size?: 'medium' | 'large'
  invalid?: boolean
  monospace?: boolean
  leadingVisual?: ReactNode
  trailingAction?: ReactNode
}

const SIZE_CLASSES: Record<NonNullable<InputProps['size']>, string> = {
  medium: 'h-[var(--control-medium-size)] text-body-medium',
  large: 'h-[var(--control-large-size)] text-body-large',
}

export function Input({
  size = 'large',
  invalid = false,
  monospace = false,
  leadingVisual,
  trailingAction,
  className,
  ...props
}: InputProps): ReactNode {
  return (
    <div className="relative flex items-center">
      {leadingVisual ? (
        <span className="pointer-events-none absolute left-3 text-fg-muted" aria-hidden="true">
          {leadingVisual}
        </span>
      ) : null}
      <input
        aria-invalid={invalid || undefined}
        className={cn(
          'w-full rounded-control border border-border-default bg-[var(--control-bgColor-rest)] text-fg-default placeholder:text-fg-subtle',
          'shadow-[var(--shadow-resting-small)]',
          'transition-[border-color,box-shadow] duration-[var(--duration-fast)] ease-[var(--easing)]',
          'hover:border-border-neutral-emphasis',
          'focus:outline-none',
          'disabled:cursor-not-allowed disabled:bg-[var(--control-bgColor-disabled)] disabled:text-fg-disabled',
          SIZE_CLASSES[size],
          leadingVisual ? 'pl-9' : 'pl-3',
          trailingAction ? 'pr-9' : 'pr-3',
          monospace ? 'font-mono' : null,
          invalid ? 'border-[var(--borderColor-danger-emphasis)]' : null,
          className,
        )}
        {...props}
      />
      {trailingAction ? (
        <span className="absolute right-2 flex items-center">{trailingAction}</span>
      ) : null}
    </div>
  )
}
