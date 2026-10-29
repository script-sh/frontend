'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Field } from '@/shared/ui/field'
import { Select } from '@/shared/ui/select'
import type { VisibilityValue } from '../api/types'

export type AccessSectionProps = {
  visibility: VisibilityValue
  latestLinkEnabled: boolean
  saving: boolean
  error: string | undefined
  onVisibilityChange(visibility: VisibilityValue): void
  onLatestLinkChange(enabled: boolean): void
}

export function AccessSection({
  visibility,
  latestLinkEnabled,
  saving,
  error,
  onVisibilityChange,
  onLatestLinkChange,
}: AccessSectionProps): ReactNode {
  const t = useTranslations('playbooks.settings.access')

  return (
    <section className="flex flex-col gap-4 rounded-large border border-border-default bg-default p-5 shadow-[var(--shadow-resting-medium)] sm:p-6">
      <h2 className="m-0 text-title-small">{t('section')}</h2>
      <Field label={t('visibility')} description={t(`visibilityHint.${visibility}`)} error={error}>
        <Select
          value={visibility}
          disabled={saving}
          options={[
            { value: 'public', label: t('public') },
            { value: 'private', label: t('private') },
          ]}
          onChange={(event) => onVisibilityChange(event.target.value as VisibilityValue)}
        />
      </Field>
      {visibility === 'public' ? (
        <label className="flex items-start gap-2">
          <input
            type="checkbox"
            checked={latestLinkEnabled}
            disabled={saving}
            onChange={(event) => onLatestLinkChange(event.target.checked)}
            className="mt-1 size-4 shrink-0 accent-[var(--fgColor-accent)]"
          />
          <span className="flex flex-col gap-0.5">
            <span className="text-body-medium">{t('latestLink')}</span>
            <span className="text-body-small text-fg-muted">{t('latestLinkHint')}</span>
          </span>
        </label>
      ) : null}
    </section>
  )
}
