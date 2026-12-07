'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'
import type { OsTargetValue } from '../api/types'
import { isEveryTarget, OS_TARGET_LABEL, OS_TARGETS } from '../model/os-target'
import { osColor } from './os-mark'

export type TargetsFieldProps = {
  value: readonly OsTargetValue[]
  error?: string | undefined
  disabled?: boolean
  onChange(value: OsTargetValue[]): void
}

const CHIP =
  'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-body-small transition-colors duration-[var(--duration-fast)]'

function chipClass(active: boolean): string {
  return cn(
    CHIP,
    active
      ? 'border-[var(--borderColor-accent-emphasis)] bg-accent-muted text-fg-accent'
      : 'border-border-default bg-default text-fg-muted hover:border-border-neutral-emphasis hover:text-fg-default',
  )
}

export function TargetsField({ value, error, disabled, onChange }: TargetsFieldProps): ReactNode {
  const t = useTranslations('playbooks')

  return (
    <div className="grid gap-2">
      <fieldset disabled={disabled} className="m-0 border-0 p-0 disabled:opacity-60">
        <legend className="mb-1.5 p-0 text-body-medium text-weight-medium text-fg-default">
          {t('editor.osTargetLabel')}
        </legend>
        <TargetChips value={value} onChange={onChange} />
        <p
          role={error ? 'alert' : undefined}
          className="mt-1 min-h-5 text-body-small text-fg-danger"
        >
          {error ?? ''}
        </p>
      </fieldset>
      <p className="m-0 text-body-small text-fg-muted">{t('editor.targetsHint')}</p>
    </div>
  )
}

export function TargetChips({
  value,
  label,
  onChange,
}: {
  value: readonly OsTargetValue[]
  label?: string
  onChange(value: OsTargetValue[]): void
}): ReactNode {
  const t = useTranslations('playbooks')
  const every = isEveryTarget(value)

  function toggle(target: OsTargetValue): void {
    onChange(OS_TARGETS.filter((os) => (os === target ? !value.includes(os) : value.includes(os))))
  }

  return (
    <fieldset
      aria-label={label}
      className="m-0 flex min-w-0 flex-wrap items-center gap-1.5 border-0 p-0"
    >
      <button
        type="button"
        aria-pressed={every}
        className={chipClass(every)}
        onClick={() => onChange([...OS_TARGETS])}
      >
        {t('anyLinux')}
      </button>
      {OS_TARGETS.map((target) => (
        <button
          key={target}
          type="button"
          aria-pressed={value.includes(target)}
          className={chipClass(!every && value.includes(target))}
          onClick={() => toggle(target)}
        >
          <span
            aria-hidden="true"
            className="inline-block size-2 rounded-full"
            style={{ backgroundColor: osColor([target]) }}
          />
          {OS_TARGET_LABEL[target]}
        </button>
      ))}
    </fieldset>
  )
}
