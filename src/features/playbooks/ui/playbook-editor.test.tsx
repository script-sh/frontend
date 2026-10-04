import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/shared/lib/http/api-error'
import { postPlaybookDelete } from '../api/delete-playbook'
import { getPlaybook } from '../api/get-playbook'
import { postVersion } from '../api/mint-version'
import { patchPlaybook } from '../api/rename-playbook'
import { envelopeJson, playbookResponse } from '../model/draft-fixtures'
import { __resetDraftStorageForTests } from '../model/draft-storage'
import { PlaybookEditor } from './playbook-editor'
import { renderWithProviders } from './test-harness'

vi.mock('../api/get-playbook', () => ({ getPlaybook: vi.fn() }))
vi.mock('../api/mint-version', () => ({ postVersion: vi.fn() }))
vi.mock('../api/rename-playbook', () => ({ patchPlaybook: vi.fn() }))
vi.mock('../api/delete-playbook', () => ({ postPlaybookDelete: vi.fn() }))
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
  vi.mocked(postPlaybookDelete).mockResolvedValue(undefined)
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

    await screen.findByText('This playbook is too large to send. Remove or shorten a step.')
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

    await screen.findByText(/the playbook moved to version 2 while you were editing/i)
    expect(postVersion).not.toHaveBeenCalled()
    expect(screen.queryByRole('alertdialog')).toBeNull()

    const region = screen.getByText(/the playbook moved to version 2/i).closest('[aria-live]')
    expect(region).toHaveAttribute('aria-live', 'polite')
    await waitFor(() => expect(region).toBe(document.activeElement))
  })
})

describe('the loaded title', () => {
  it('opens with the playbook title and offers no rename until it is edited', async () => {
    await openEditor()

    expect(screen.getByLabelText('Title')).toHaveValue('Nginx on a fresh box')
    expect(screen.queryByRole('button', { name: 'Rename' })).toBeNull()
  })

  it('gates delete on the new title once a rename succeeds', async () => {
    vi.mocked(patchPlaybook).mockImplementation((_id, body) => {
      const { current_version, default_context, ...summary } = playbookResponse(1)
      return Promise.resolve({
        ...summary,
        title: body.title,
        current_version: { ...current_version, step_count: current_version.steps.length },
      })
    })
    await openEditor()

    await userEvent.clear(screen.getByLabelText('Title'))
    await userEvent.type(screen.getByLabelText('Title'), 'Renamed box')
    await userEvent.click(screen.getByRole('button', { name: 'Rename' }))
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Rename' })).toBeNull())

    await userEvent.click(screen.getByRole('button', { name: 'Delete this playbook' }))
    await userEvent.type(screen.getByLabelText('Type the title exactly to confirm'), 'Renamed box')

    const confirm = screen.getByRole('button', { name: 'Delete' })
    expect(confirm).not.toHaveAttribute('aria-disabled')
    await userEvent.click(confirm)
    expect(postPlaybookDelete).toHaveBeenCalledWith('pb-1', { confirm_title: 'Renamed box' })
  })
})

describe('adding a step', () => {
  it('moves the caret into the new step so the keyboard never has to hunt for it', async () => {
    await openEditor()

    await userEvent.click(screen.getByRole('button', { name: 'Add step' }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Directory' }))

    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Path')))
  })
})
