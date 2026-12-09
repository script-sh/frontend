'use client'

import * as PopoverPrimitive from '@radix-ui/react-popover'
import type { ReactNode } from 'react'
import { IconHelp } from './icon'

export function HelpTip({ label, children }: { label: string; children: ReactNode }): ReactNode {
  return (
    <PopoverPrimitive.Root>
      <PopoverPrimitive.Trigger
        aria-label={label}
        className="inline-flex size-5 shrink-0 items-center justify-center rounded-full text-fg-subtle transition-colors duration-[var(--duration-fast)] hover:bg-hover hover:text-fg-default"
      >
        <IconHelp size={14} />
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          side="bottom"
          align="start"
          sideOffset={6}
          collisionPadding={8}
          className="tooltip-in z-50 max-w-80 rounded-large border border-border-default bg-overlay p-3 text-body-small text-fg-muted shadow-[var(--shadow-floating-small)]"
        >
          {children}
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  )
}

export const Popover = PopoverPrimitive.Root
export const PopoverTrigger = PopoverPrimitive.Trigger

export function PopoverContent({
  children,
  align = 'end',
  label,
}: {
  children: ReactNode
  align?: 'start' | 'center' | 'end'
  label: string
}): ReactNode {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        aria-label={label}
        side="bottom"
        align={align}
        sideOffset={6}
        collisionPadding={8}
        className="tooltip-in z-50 w-80 rounded-large border border-border-default bg-overlay p-1.5 shadow-[var(--shadow-floating-small)]"
      >
        {children}
      </PopoverPrimitive.Content>
    </PopoverPrimitive.Portal>
  )
}
