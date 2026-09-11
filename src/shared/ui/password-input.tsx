'use client'

import { useTranslations } from 'next-intl'
import type { ChangeEvent, ReactNode } from 'react'
import { useId, useState } from 'react'
import { byteLength } from '@/shared/lib/format/bytes'
import { Button } from './button'
import { IconEye, IconEyeOff } from './icon'
import { Input, type InputProps } from './input'

export type PasswordInputProps = Omit<InputProps, 'type' | 'trailingAction'> & {
  showByteCount?: boolean
}

const BYTE_COUNT_THRESHOLD = 64
const MAX_BYTES = 72

export function PasswordInput({
  showByteCount = false,
  value,
  defaultValue,
  onChange,
  id,
  'aria-describedby': ariaDescribedBy,
  ...props
}: PasswordInputProps): ReactNode {
  const [visible, setVisible] = useState(false)
  const [uncontrolledValue, setUncontrolledValue] = useState(
    typeof defaultValue === 'string' ? defaultValue : '',
  )
  const t = useTranslations('common')
  const generatedId = useId()
  const inputId = id ?? generatedId
  const byteCountId = `${inputId}-byte-count`

  const currentValue = typeof value === 'string' ? value : uncontrolledValue

  const handleChange = (event: ChangeEvent<HTMLInputElement>): void => {
    setUncontrolledValue(event.currentTarget.value)
    onChange?.(event)
  }

  const bytes = byteLength(currentValue)
  const showCounter = showByteCount && bytes > BYTE_COUNT_THRESHOLD
  const describedBy = [ariaDescribedBy, showCounter ? byteCountId : undefined]
    .filter((part) => part !== undefined)
    .join(' ')

  return (
    <div>
      <Input
        {...props}
        id={inputId}
        type={visible ? 'text' : 'password'}
        value={value}
        defaultValue={defaultValue}
        onChange={handleChange}
        aria-describedby={describedBy.length > 0 ? describedBy : undefined}
        trailingAction={
          <Button
            type="button"
            variant="invisible"
            size="small"
            aria-pressed={visible}
            aria-label={visible ? t('hidePassword') : t('showPassword')}
            onClick={() => setVisible((current) => !current)}
          >
            {visible ? <IconEyeOff /> : <IconEye />}
          </Button>
        }
      />
      {showCounter ? (
        <p id={byteCountId} className="mt-1 text-body-small text-fg-muted">
          {bytes} / {MAX_BYTES} bytes
        </p>
      ) : null}
    </div>
  )
}
