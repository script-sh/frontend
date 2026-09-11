'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { useId } from 'react'
import { cn } from '@/shared/lib/cn'
import type { ThemePreference } from '@/shared/providers/theme-provider'
import { IconDeviceDesktop, IconMoon, IconSun } from '@/shared/ui/icon'
import { MenuRadioGroup, MenuRadioItem } from '@/shared/ui/menu'
import { VisuallyHidden } from '@/shared/ui/visually-hidden'
import { useTheme } from '../model/use-theme'

const OPTIONS: readonly ThemePreference[] = ['system', 'light', 'dark']

const OPTION_ICON: Record<ThemePreference, ReactNode> = {
  system: <IconDeviceDesktop />,
  light: <IconSun />,
  dark: <IconMoon />,
}

export function ThemeRadioGroup({ as }: { as: 'menu' | 'inline' }): ReactNode {
  const { theme, setTheme } = useTheme()
  const t = useTranslations('preferences')
  const groupName = useId()

  if (as === 'menu') {
    return (
      <MenuRadioGroup value={theme} onValueChange={(value) => setTheme(value as ThemePreference)}>
        {OPTIONS.map((option) => (
          <MenuRadioItem key={option} value={option}>
            {OPTION_ICON[option]}
            {t(`theme.${option}`)}
          </MenuRadioItem>
        ))}
      </MenuRadioGroup>
    )
  }

  return (
    <div
      role="radiogroup"
      aria-label={t('theme.label')}
      className="inline-flex rounded-medium border border-border-default p-0.5"
    >
      {OPTIONS.map((option) => (
        <label
          key={option}
          className={cn(
            'flex cursor-pointer items-center gap-1 rounded-small px-2 py-1 text-body-small',
            'has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2',
            'has-[:focus-visible]:outline-[var(--focus-outlineColor)]',
            theme === option ? 'bg-neutral-muted text-fg-default' : 'text-fg-muted',
          )}
        >
          <input
            type="radio"
            name={groupName}
            value={option}
            checked={theme === option}
            onChange={() => setTheme(option)}
            className="sr-only"
          />
          {OPTION_ICON[option]}
          <VisuallyHidden>{t(`theme.${option}`)}</VisuallyHidden>
        </label>
      ))}
    </div>
  )
}
