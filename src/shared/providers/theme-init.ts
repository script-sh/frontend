export type ThemePreference = 'system' | 'light' | 'dark'

export const THEME_STORAGE_KEY = 'sh:theme'

export const DEFAULT_THEME: ThemePreference = 'dark'

export const THEME_INIT_SCRIPT = `
  try {
    var s = localStorage.getItem('${THEME_STORAGE_KEY}') || '${DEFAULT_THEME}'
    var d = s === 'dark' || (s === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
    document.documentElement.classList.toggle('dark', d)
    document.documentElement.style.colorScheme = d ? 'dark' : 'light'
  } catch (e) {}
`
