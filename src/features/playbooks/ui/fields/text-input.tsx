'use client'

import type { ComponentProps, ReactNode } from 'react'
import { Input } from '@/shared/ui/input'
import { Select } from '@/shared/ui/select'

type Forwarded = Omit<ComponentProps<'input'>, 'value' | 'onChange' | 'size'>

export function CodeInput({
  value,
  onChange,
  ...forwarded
}: Forwarded & { value: string; onChange(value: string): void }): ReactNode {
  return (
    <Input
      {...forwarded}
      value={value}
      monospace
      autoComplete="off"
      spellCheck={false}
      onChange={(event) => onChange(event.target.value)}
    />
  )
}

type ForwardedSelect = Omit<ComponentProps<'select'>, 'value' | 'onChange' | 'size' | 'children'>

export function PresenceSelect({
  value,
  presentLabel,
  absentLabel,
  onChange,
  ...forwarded
}: ForwardedSelect & {
  value: 'present' | 'absent'
  presentLabel: string
  absentLabel: string
  onChange(value: 'present' | 'absent'): void
}): ReactNode {
  return (
    <Select
      {...forwarded}
      size="large"
      value={value}
      options={[
        { value: 'present', label: presentLabel },
        { value: 'absent', label: absentLabel },
      ]}
      onChange={(event) => onChange(event.target.value === 'absent' ? 'absent' : 'present')}
    />
  )
}
