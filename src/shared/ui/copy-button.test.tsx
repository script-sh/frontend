import { act, fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '@/shared/lib/test/render-with-providers'
import { CopyBlock } from './copy-block'

const VALUE = '  scriptsh agent install --token st_a1b2  \n\tsecond line  \n'

function stubClipboard(writeText: (text: string) => Promise<void>): void {
  vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })
}

async function settle(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
}

afterEach(() => {
  vi.restoreAllMocks()
  Reflect.deleteProperty(document, 'execCommand')
})

describe('CopyBlock', () => {
  it('copies exactly the text it shows, whitespace and final newline included', async () => {
    const user = userEvent.setup()
    const { container } = renderWithProviders(<CopyBlock value={VALUE} label="Copy the command" />)

    await user.click(screen.getByRole('button', { name: 'Copy the command' }))

    const shown = container.querySelector('pre')?.textContent
    expect(shown).toBe(VALUE)
    expect(await navigator.clipboard.readText()).toBe(shown)
    expect(await screen.findByRole('status')).toHaveTextContent('Copied')
  })

  it('falls back to a selection copy of the same text when the clipboard API refuses', async () => {
    stubClipboard(() => Promise.reject(new DOMException('denied', 'NotAllowedError')))
    let selected: string | null = null
    Object.defineProperty(document, 'execCommand', {
      configurable: true,
      value: vi.fn(() => {
        selected = document.querySelector('textarea')?.value ?? null
        return true
      }),
    })
    renderWithProviders(<CopyBlock value={VALUE} label="Copy the command" />)

    fireEvent.click(screen.getByRole('button', { name: 'Copy the command' }))
    await settle()

    expect(selected).toBe(VALUE)
    expect(screen.getByRole('status')).toHaveTextContent('Copied')
  })

  it('says it could not copy when neither the clipboard API nor the fallback works', async () => {
    stubClipboard(() => Promise.reject(new DOMException('insecure', 'NotAllowedError')))
    Object.defineProperty(document, 'execCommand', {
      configurable: true,
      value: vi.fn(() => {
        throw new Error('unsupported')
      }),
    })
    renderWithProviders(<CopyBlock value={VALUE} label="Copy the command" />)

    const button = screen.getByRole('button', { name: 'Copy the command' })
    fireEvent.click(button)
    await settle()

    expect(button).toHaveAttribute('data-copy-state', 'failed')
    expect(screen.getByRole('status')).toHaveTextContent('Could not copy')
  })
})
