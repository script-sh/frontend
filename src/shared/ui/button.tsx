import type { ComponentProps, MouseEvent, ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'
import { Spinner } from './spinner'

export type ButtonProps = ComponentProps<'button'> & {
  variant?: 'primary' | 'default' | 'danger' | 'invisible'
  size?: 'small' | 'medium' | 'large'
  loading?: boolean
  leadingIcon?: ReactNode
  fullWidth?: boolean
}

const VARIANT_CLASSES: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary:
    'bg-[var(--button-primary-bgColor-rest)] text-[var(--button-primary-fgColor)] border-transparent shadow-[var(--shadow-primary-glow)] hover:bg-[var(--button-primary-bgColor-hover)] active:bg-[var(--button-primary-bgColor-active)]',
  default:
    'bg-[var(--button-default-bgColor-rest)] text-fg-default border-border-default shadow-[var(--shadow-resting-small)] hover:bg-[var(--button-default-bgColor-hover)] hover:border-border-neutral-emphasis active:bg-[var(--button-default-bgColor-active)]',
  danger:
    'bg-[var(--button-danger-bgColor-rest)] text-[var(--fgColor-onEmphasis)] border-transparent hover:bg-[var(--button-danger-bgColor-hover)] active:bg-[var(--button-danger-bgColor-active)]',
  invisible:
    'bg-transparent text-fg-muted border-transparent hover:text-fg-default hover:bg-[var(--button-invisible-bgColor-hover)] active:bg-[var(--button-invisible-bgColor-active)]',
}

const SIZE_CLASSES: Record<NonNullable<ButtonProps['size']>, string> = {
  small: 'h-[var(--control-small-size)] gap-1.5 px-2.5 text-body-small',
  medium: 'h-[var(--control-medium-size)] gap-2 px-3.5 text-body-medium',
  large: 'h-[var(--control-large-size)] gap-2 px-5 text-body-medium',
}

function hasAccessibleName(
  props: Pick<ButtonProps, 'children' | 'aria-label' | 'aria-labelledby'>,
): boolean {
  if (props.children) return true
  if (props['aria-label']) return true
  if (props['aria-labelledby']) return true
  return false
}

export function Button({
  variant = 'default',
  size = 'medium',
  loading = false,
  leadingIcon,
  fullWidth = false,
  disabled,
  className,
  children,
  onClick,
  type = 'button',
  ...props
}: ButtonProps): ReactNode {
  const isDisabled = Boolean(disabled) || loading

  if (process.env.NODE_ENV !== 'production' && !hasAccessibleName({ children, ...props })) {
    console.warn('Button: an icon-only button needs an aria-label for its accessible name.')
  }

  const handleClick = (event: MouseEvent<HTMLButtonElement>): void => {
    if (isDisabled) {
      event.preventDefault()
      return
    }
    onClick?.(event)
  }

  return (
    <button
      type={type}
      aria-disabled={isDisabled || undefined}
      aria-busy={loading || undefined}
      onClick={handleClick}
      style={{ fontWeight: 'var(--text-weight-medium)' }}
      className={cn(
        'relative inline-flex select-none items-center justify-center whitespace-nowrap rounded-control border',
        'transition-[background-color,border-color,color,box-shadow,transform] duration-[var(--duration-fast)] ease-[var(--easing)]',
        !isDisabled && 'active:translate-y-px',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        fullWidth && 'w-full',
        isDisabled && 'cursor-not-allowed opacity-60',
        className,
      )}
      {...props}
    >
      <span className={cn('inline-flex items-center justify-center gap-2', loading && 'invisible')}>
        {leadingIcon}
        {children}
      </span>
      {loading ? (
        <span className="absolute inset-0 inline-flex items-center justify-center">
          <Spinner size={size === 'large' ? 24 : 16} />
        </span>
      ) : null}
    </button>
  )
}
