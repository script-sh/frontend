import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'
import { IconChevronDown } from './icon'

export type SelectOption = { value: string; label: string }

export type SelectProps = Omit<ComponentProps<'select'>, 'size' | 'children'> & {
  options: readonly SelectOption[]
  invalid?: boolean
  size?: 'medium' | 'large'
}

const SIZE_CLASSES: Record<NonNullable<SelectProps['size']>, string> = {
  medium: 'h-[var(--control-medium-size)] text-body-medium',
  large: 'h-[var(--control-large-size)] text-body-large',
}

export function Select({
  options,
  invalid = false,
  size = 'medium',
  className,
  ...props
}: SelectProps): ReactNode {
  return (
    <div className="relative flex items-center">
      <select
        aria-invalid={invalid || undefined}
        className={cn(
          'w-full cursor-pointer appearance-none rounded-control border border-border-default pr-9 pl-3',
          'bg-[var(--control-bgColor-rest)] text-fg-default shadow-[var(--shadow-resting-small)]',
          'transition-[border-color,box-shadow] duration-[var(--duration-fast)] ease-[var(--easing)]',
          'hover:border-border-neutral-emphasis',
          'focus:outline-none',
          'disabled:cursor-not-allowed disabled:bg-[var(--control-bgColor-disabled)] disabled:text-fg-disabled',
          SIZE_CLASSES[size],
          invalid ? 'border-[var(--borderColor-danger-emphasis)]' : null,
          className,
        )}
        {...props}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <span className="pointer-events-none absolute right-3 text-fg-muted">
        <IconChevronDown />
      </span>
    </div>
  )
}
