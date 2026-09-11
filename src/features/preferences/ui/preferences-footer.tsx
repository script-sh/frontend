'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import type { Locale } from '@/shared/i18n/locales'
import type { ThemePreference } from '@/shared/providers/theme-provider'
import { IconChevronDown, IconDeviceDesktop, IconGlobe, IconMoon, IconSun } from '@/shared/ui/icon'
import { Menu, MenuContent, MenuTrigger } from '@/shared/ui/menu'
import { useLocalePreference } from '../model/use-locale'
import { useTheme } from '../model/use-theme'
import { LocaleRadioGroup } from './locale-radio-group'
import { ThemeRadioGroup } from './theme-radio-group'

const LOCALE_LABEL: Record<Locale, string> = { en: 'English', ru: 'Русский' }

const THEME_ICON: Record<ThemePreference, ReactNode> = {
  system: <IconDeviceDesktop />,
  light: <IconSun />,
  dark: <IconMoon />,
}

const TRIGGER_CLASS =
  'flex items-center gap-1.5 rounded-medium px-2 py-1 text-body-small text-fg-muted outline-none transition-colors duration-[var(--duration-instant)] ease-[var(--easing)] hover:bg-hover data-[state=open]:bg-hover'

export function PreferencesFooter(): ReactNode {
  const t = useTranslations('preferences')
  const { locale } = useLocalePreference()
  const { theme } = useTheme()

  return (
    <footer className="flex items-center justify-center gap-2 py-8">
      <Menu>
        <MenuTrigger className={TRIGGER_CLASS}>
          <IconGlobe />
          {t('language.label')}: {LOCALE_LABEL[locale]}
          <IconChevronDown />
        </MenuTrigger>
        <MenuContent align="center">
          <LocaleRadioGroup as="menu" />
        </MenuContent>
      </Menu>

      <Menu>
        <MenuTrigger className={TRIGGER_CLASS}>
          {THEME_ICON[theme]}
          {t('theme.label')}: {t(`theme.${theme}`)}
          <IconChevronDown />
        </MenuTrigger>
        <MenuContent align="center">
          <ThemeRadioGroup as="menu" />
        </MenuContent>
      </Menu>
    </footer>
  )
}
