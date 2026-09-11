'use client'

import type { ThemeContextValue } from '@/shared/providers/theme-provider'
import { useThemeContext } from '@/shared/providers/theme-provider'

export type { ResolvedTheme, ThemePreference } from '@/shared/providers/theme-provider'

export function useTheme(): ThemeContextValue {
  return useThemeContext()
}
