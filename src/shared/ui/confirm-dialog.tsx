'use client'

import * as AlertDialogPrimitive from '@radix-ui/react-alert-dialog'
import type { ReactNode } from 'react'
import { useRef } from 'react'
import { Button } from './button'
import { Flash } from './flash'

export type ConfirmDialogProps = {
  open: boolean
  onOpenChange(open: boolean): void
  title: string
  description: ReactNode
  confirmLabel: string
  cancelLabel: string
  tone?: 'danger' | 'default'
  busy?: boolean
  confirmDisabled?: boolean
  error?: ReactNode
  children?: ReactNode
  onConfirm(): void
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel,
  tone = 'danger',
  busy = false,
  confirmDisabled = false,
  error,
  children,
  onConfirm,
}: ConfirmDialogProps): ReactNode {
  const cancelRef = useRef<HTMLButtonElement>(null)
  const extraFieldsRef = useRef<HTMLDivElement>(null)

  return (
    <AlertDialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialogPrimitive.Portal>
        <AlertDialogPrimitive.Overlay className="dialog-overlay fixed inset-0 z-50 bg-[var(--overlay-backdrop-bgColor)] backdrop-blur-sm" />
        <AlertDialogPrimitive.Content
          className="dialog-surface fixed top-1/2 left-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xlarge border border-border-default bg-overlay p-6 shadow-[var(--shadow-floating-small)]"
          onOpenAutoFocus={(event) => {
            event.preventDefault()
            const firstField = extraFieldsRef.current?.querySelector<HTMLElement>(
              'input, button, textarea, select',
            )
            ;(firstField ?? cancelRef.current)?.focus()
          }}
        >
          <AlertDialogPrimitive.Title className="text-title-medium">
            {title}
          </AlertDialogPrimitive.Title>
          <AlertDialogPrimitive.Description className="mt-2 text-body-medium text-fg-muted">
            {description}
          </AlertDialogPrimitive.Description>
          {children ? (
            <div ref={extraFieldsRef} className="mt-4">
              {children}
            </div>
          ) : null}
          {error ? (
            <div className="mt-4">
              <Flash tone="danger">{error}</Flash>
            </div>
          ) : null}
          <div className="mt-6 flex justify-end gap-2">
            <AlertDialogPrimitive.Cancel asChild>
              <Button ref={cancelRef} variant="default">
                {cancelLabel}
              </Button>
            </AlertDialogPrimitive.Cancel>
            <Button
              variant={tone === 'danger' ? 'danger' : 'primary'}
              loading={busy}
              disabled={confirmDisabled}
              onClick={onConfirm}
            >
              {confirmLabel}
            </Button>
          </div>
        </AlertDialogPrimitive.Content>
      </AlertDialogPrimitive.Portal>
    </AlertDialogPrimitive.Root>
  )
}
