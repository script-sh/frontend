'use client'

import * as DialogPrimitive from '@radix-ui/react-dialog'
import type { ReactNode, RefObject } from 'react'
import { cn } from '@/shared/lib/cn'
import { IconClose } from './icon'

const WIDTH = {
  small: 'max-w-md',
  medium: 'max-w-xl',
  large: 'max-w-3xl',
} as const

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  icon,
  size = 'small',
  closeLabel,
  returnFocusRef,
  children,
  footer,
  className,
}: {
  open: boolean
  onOpenChange(open: boolean): void
  title: ReactNode
  description?: ReactNode
  icon?: ReactNode
  size?: keyof typeof WIDTH
  closeLabel: string
  returnFocusRef?: RefObject<HTMLElement | null>
  children: ReactNode
  footer?: ReactNode
  className?: string
}): ReactNode {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="dialog-overlay fixed inset-0 z-50 bg-[var(--overlay-backdrop-bgColor)] backdrop-blur-sm" />
        <DialogPrimitive.Content
          className={cn(
            'dialog-surface fixed top-1/2 left-1/2 z-50 flex max-h-[min(44rem,calc(100vh-4rem))] w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col rounded-xlarge border border-border-default bg-overlay shadow-[var(--shadow-floating-small)]',
            WIDTH[size],
            className,
          )}
          onCloseAutoFocus={(event) => {
            if (returnFocusRef?.current) {
              event.preventDefault()
              returnFocusRef.current.focus()
            }
          }}
        >
          <div className="flex items-start gap-3 px-6 pt-6 pb-4">
            {icon}
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <DialogPrimitive.Title className="m-0 text-title-medium">
                {title}
              </DialogPrimitive.Title>
              {description === undefined ? (
                <DialogPrimitive.Description className="sr-only">
                  {title}
                </DialogPrimitive.Description>
              ) : (
                <DialogPrimitive.Description className="m-0 text-body-small text-fg-muted">
                  {description}
                </DialogPrimitive.Description>
              )}
            </div>
            <DialogPrimitive.Close
              aria-label={closeLabel}
              className="-mt-1 -mr-2 inline-flex size-8 shrink-0 items-center justify-center rounded-medium text-fg-muted transition-colors duration-[var(--duration-fast)] hover:bg-hover hover:text-fg-default"
            >
              <IconClose />
            </DialogPrimitive.Close>
          </div>
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-6 pb-6">{children}</div>
          {footer === undefined ? null : (
            <div className="flex items-center justify-end gap-2 border-border-muted border-t px-6 py-4">
              {footer}
            </div>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
