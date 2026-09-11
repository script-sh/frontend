'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { useId } from 'react'
import { type Locale, locales } from '@/shared/i18n/locales'
import { cn } from '@/shared/lib/cn'
import { IconGlobe } from '@/shared/ui/icon'
import { MenuRadioGroup, MenuRadioItem } from '@/shared/ui/menu'
import { useLocalePreference } from '../model/use-locale'

const LOCALE_LABEL: Record<Locale, string> = { en: 'English', ru: 'Русский' }

export function LocaleRadioGroup({ as }: { as: 'menu' | 'inline' }): ReactNode {
  const { locale, setLocale } = useLocalePreference()
  const t = useTranslations('preferences')
  const groupName = useId()

  if (as === 'menu') {
    return (
      <MenuRadioGroup value={locale} onValueChange={(value) => setLocale(value as Locale)}>
        {locales.map((option) => (
          <MenuRadioItem key={option} value={option}>
            {LOCALE_LABEL[option]}
          </MenuRadioItem>
        ))}
      </MenuRadioGroup>
    )
  }

  return (
    <div
      role="radiogroup"
      aria-label={t('language.label')}
      className="inline-flex items-center gap-1 rounded-medium border border-border-default p-0.5"
    >
      <IconGlobe />
      {locales.map((option) => (
        <label
          key={option}
          className={cn(
            'cursor-pointer rounded-small px-2 py-1 text-body-small',
            'has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2',
            'has-[:focus-visible]:outline-[var(--focus-outlineColor)]',
            locale === option ? 'bg-neutral-muted text-fg-default' : 'text-fg-muted',
          )}
        >
          <input
            type="radio"
            name={groupName}
            value={option}
            checked={locale === option}
            onChange={() => setLocale(option)}
            className="sr-only"
          />
          {LOCALE_LABEL[option]}
        </label>
      ))}
    </div>
  )
}
