import { render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it } from 'vitest'
import { THEME_INIT_SCRIPT, ThemeProvider, useThemeContext } from './theme-provider'

function runInitScript(): void {
  new Function(THEME_INIT_SCRIPT)()
}

function StoredPreference(): ReactNode {
  return <output>{useThemeContext().theme}</output>
}

beforeEach(() => {
  window.localStorage.clear()
  document.documentElement.classList.remove('dark')
  document.documentElement.style.colorScheme = ''
})

describe('the theme default', () => {
  it('paints dark before first paint when nothing is stored and the OS prefers light', () => {
    runInitScript()

    expect(document.documentElement).toHaveClass('dark')
  })

  it('leaves a stored light preference alone', () => {
    window.localStorage.setItem('sh:theme', 'light')

    runInitScript()

    expect(document.documentElement).not.toHaveClass('dark')
  })

  it('keeps a stored system preference as system rather than collapsing it to the default', async () => {
    window.localStorage.setItem('sh:theme', 'system')

    render(
      <ThemeProvider>
        <StoredPreference />
      </ThemeProvider>,
    )

    expect(await screen.findByText('system')).toBeInTheDocument()
  })
})
