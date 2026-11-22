import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/shared/lib/http/api-error'
import { apiJson } from '@/shared/lib/http/client'
import { renderWithProviders } from '@/shared/lib/test/render-with-providers'
import { renderCard } from './cards'

vi.mock('@/shared/lib/http/client', async (original) => ({
  ...(await original<typeof import('@/shared/lib/http/client')>()),
  apiJson: vi.fn(),
}))

const ID = '3f0c1b52-8d34-4c0a-9a53-7a5a0c9d1e11'

function failWith(status: number): void {
  vi.mocked(apiJson).mockRejectedValue(
    new ApiError({ status, code: 'x', message: 'x', requestId: null }),
  )
}

function show(value: Parameters<typeof renderCard>[0]) {
  return renderWithProviders(<div>{renderCard(value, { workspaceId: 'ws', compact: true })}</div>)
}

describe('a card whose fetch fails', () => {
  it.each([
    [404, 'No longer exists'],
    [403, 'Not available to you'],
  ])('shows only the line for a %i, nothing else', async (status, line) => {
    failWith(status)
    const { container } = show({ card: 'playbook', playbookId: ID })

    expect(await screen.findByText(line)).toBeTruthy()
    expect(container.textContent).toBe(line)
  })

  it('shows the 404 line for a version card whose version is gone', async () => {
    failWith(404)
    const { container } = show({ card: 'version', versionId: ID })

    expect(await screen.findByText('No longer exists')).toBeTruthy()
    expect(container.querySelector('a')).toBeNull()
  })
})
