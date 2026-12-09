'use client'

import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu'
import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'
import { IconCheck } from './icon'

export const Menu = DropdownMenuPrimitive.Root
export const MenuTrigger = DropdownMenuPrimitive.Trigger
export const MenuRadioGroup = DropdownMenuPrimitive.RadioGroup

const CHOICE =
  'relative flex cursor-pointer items-center gap-2 rounded-medium py-2 pr-2.5 pl-8 text-fg-default outline-none data-[highlighted]:bg-hover data-[state=checked]:text-weight-medium data-[disabled]:cursor-not-allowed data-[disabled]:text-fg-disabled'

export function MenuContent({
  className,
  sideOffset = 4,
  ...props
}: ComponentProps<typeof DropdownMenuPrimitive.Content>): ReactNode {
  return (
    <DropdownMenuPrimitive.Portal>
      <DropdownMenuPrimitive.Content
        sideOffset={sideOffset}
        collisionPadding={8}
        className={cn(
          'menu-surface z-50 min-w-56 rounded-large border border-border-default bg-overlay p-1.5 text-body-medium shadow-[var(--shadow-floating-small)] backdrop-blur-xl',
          className,
        )}
        {...props}
      />
    </DropdownMenuPrimitive.Portal>
  )
}

export function MenuItem({
  className,
  ...props
}: ComponentProps<typeof DropdownMenuPrimitive.Item>): ReactNode {
  return (
    <DropdownMenuPrimitive.Item
      className={cn(
        'flex cursor-pointer items-center gap-2 rounded-medium px-2.5 py-2 text-fg-default outline-none',
        'data-[highlighted]:bg-hover',
        className,
      )}
      {...props}
    />
  )
}

export function MenuSeparator({
  className,
  ...props
}: ComponentProps<typeof DropdownMenuPrimitive.Separator>): ReactNode {
  return (
    <DropdownMenuPrimitive.Separator
      className={cn('my-1 h-px bg-border-muted', className)}
      {...props}
    />
  )
}

export function MenuLabel({
  className,
  ...props
}: ComponentProps<typeof DropdownMenuPrimitive.Label>): ReactNode {
  return (
    <DropdownMenuPrimitive.Label
      className={cn('px-2.5 pt-2 pb-1 text-body-small text-fg-subtle', className)}
      {...props}
    />
  )
}

export function MenuRadioItem({
  className,
  children,
  ...props
}: ComponentProps<typeof DropdownMenuPrimitive.RadioItem>): ReactNode {
  return (
    <DropdownMenuPrimitive.RadioItem className={cn(CHOICE, className)} {...props}>
      <DropdownMenuPrimitive.ItemIndicator className="absolute left-2.5 inline-flex items-center text-fg-accent">
        <IconCheck />
      </DropdownMenuPrimitive.ItemIndicator>
      {children}
    </DropdownMenuPrimitive.RadioItem>
  )
}

export function MenuCheckboxItem({
  className,
  children,
  ...props
}: ComponentProps<typeof DropdownMenuPrimitive.CheckboxItem>): ReactNode {
  return (
    <DropdownMenuPrimitive.CheckboxItem className={cn(CHOICE, className)} {...props}>
      <DropdownMenuPrimitive.ItemIndicator className="absolute left-2.5 inline-flex items-center text-fg-accent">
        <IconCheck />
      </DropdownMenuPrimitive.ItemIndicator>
      {children}
    </DropdownMenuPrimitive.CheckboxItem>
  )
}
