import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/shared/lib/http/api-error'
import { getPlaybook } from '../api/get-playbook'
import { postVersion } from '../api/mint-version'
import { envelopeJson, playbookResponse } from '../model/draft-fixtures'
import { __resetDraftStorageForTests } from '../model/draft-storage'
import { PlaybookEditor } from './playbook-editor'
import { renderWithProviders } from './test-harness'

vi.mock('../api/get-playbook', () => ({ getPlaybook: vi.fn() }))
vi.mock('../api/mint-version', () => ({ postVersion: vi.fn() }))
vi.mock('@/shared/i18n/navigation', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  useRouter: () => ({ replace: () => undefined, push: () => undefined, refresh: () => undefined }),
}))

const DEFERRED = 'sh:draft:pb-1:deferred'

async function openEditor() {
  renderWithProviders(<PlaybookEditor mode="edit" playbookId="pb-1" />)
  await screen.findByRole('button', { name: 'Publish version' })
}

beforeEach(() => {
  localStorage.clear()
  __resetDraftStorageForTests()
  vi.mocked(getPlaybook).mockResolvedValue(playbookResponse(1))
})

afterEach(() => {
  vi.resetAllMocks()
})

describe('publish error rendering', () => {
  it('renders a 413 without naming a step, because the server never looked at one', async () => {
    vi.mocked(postVersion).mockRejectedValue(
      new ApiError({ status: 413, code: 'payload_too_large', message: 'too large' }),
    )
    await openEditor()

    await userEvent.click(screen.getByRole('button', { name: 'Publish version' }))

    await screen.findByText('Too large to send. Remove or shorten a step.')
    expect(screen.getByLabelText('Package name')).not.toHaveAttribute('aria-invalid')
  })

  it('renders a step-count message for validation_error on steps, not a playbook code', async () => {
    vi.mocked(postVersion).mockRejectedValue(
      new ApiError({
        status: 422,
        code: 'validation_error',
        message: 'invalid',
        fields: [
          { field: 'steps', code: 'too_short', message: 'List should have at least 1 item' },
        ],
      }),
    )
    await openEditor()

    await userEvent.click(screen.getByRole('button', { name: 'Publish version' }))

    await screen.findByText('A playbook needs at least one step.')
  })
})

describe('T-16b feedback', () => {
  it('publishes nothing, opens no dialog, and moves focus to the banner', async () => {
    localStorage.setItem(DEFERRED, envelopeJson({ baseVersionNumber: 1, name: 'set-aside' }))
    vi.mocked(getPlaybook)
      .mockResolvedValueOnce(playbookResponse(1))
      .mockResolvedValue(playbookResponse(2))
    await openEditor()

    await userEvent.click(screen.getByRole('button', { name: 'Publish version' }))

    await screen.findByText(/version 2 appeared while you were editing/i)
    expect(postVersion).not.toHaveBeenCalled()
    expect(screen.queryByRole('alertdialog')).toBeNull()

    const region = screen.getByText(/version 2 appeared/i).closest('[aria-live]')
    expect(region).toHaveAttribute('aria-live', 'polite')
    await waitFor(() => expect(region).toBe(document.activeElement))
  })
})

describe('adding a step', () => {
  it('moves the caret into the new step so the keyboard never has to hunt for it', async () => {
    await openEditor()

    await userEvent.click(screen.getByRole('button', { name: /Add step/ }))
    await userEvent.click(screen.getByRole('button', { name: /^Directory/ }))

    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Path')))
  })

  it('takes the quick-add line from the picker search and opens the step it made', async () => {
    await openEditor()

    await userEvent.click(screen.getByRole('button', { name: /Add step/ }))
    await userEvent.type(
      screen.getByRole('searchbox', { name: 'Search step types' }),
      'package nginx{Enter}',
    )

    expect(await screen.findByLabelText('Package name')).toHaveValue('nginx')
  })

  it('opens the neighbour after the open step is removed, never an empty pane', async () => {
    await openEditor()
    await userEvent.click(screen.getByRole('button', { name: /Add step/ }))
    await userEvent.click(screen.getByRole('button', { name: /^Directory/ }))
    await screen.findByLabelText('Path')

    await userEvent.click(screen.getByRole('button', { name: 'Step actions' }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Remove step' }))

    const rows = within(screen.getByRole('list', { name: 'Steps' })).getAllByRole('listitem')
    expect(rows).toHaveLength(1)
    expect(screen.queryByLabelText('Path')).toBeNull()
    expect(screen.getByRole('region', { name: 'Step 1' })).toBeInTheDocument()
  })
})
