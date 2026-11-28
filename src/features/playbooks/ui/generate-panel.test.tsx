import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/shared/lib/http/api-error'
import { getGenerationStatus, postGenerate } from '../api/generate'
import { getPlaybook } from '../api/get-playbook'
import type { GenerateResponse } from '../api/types'
import { playbookResponse } from '../model/draft-fixtures'
import { __resetDraftStorageForTests } from '../model/draft-storage'
import { PlaybookEditor } from './playbook-editor'
import { renderWithProviders } from './test-harness'

vi.mock('../api/get-playbook', () => ({ getPlaybook: vi.fn() }))
vi.mock('../api/generate', () => ({ getGenerationStatus: vi.fn(), postGenerate: vi.fn() }))
vi.mock('@/shared/i18n/navigation', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  useRouter: () => ({ replace: () => undefined, push: () => undefined, refresh: () => undefined }),
}))

function answer(overrides: Partial<GenerateResponse> = {}): GenerateResponse {
  return {
    ok: true,
    title: 'Redis box',
    steps: [
      { payload: { module: 'package', name: 'nginx', state: 'present' }, context: null },
      { payload: { module: 'package', name: 'redis-server', state: 'present' }, context: null },
    ],
    notes: ['Port 22 stays open.'],
    findings: [],
    required_variables: [],
    attempts: 1,
    remaining: 4,
    ...overrides,
  }
}

async function describeAndSubmit(text: string, button: string): Promise<void> {
  await userEvent.type(await screen.findByLabelText('Description'), text)
  await userEvent.click(screen.getByRole('button', { name: button }))
}

async function openEditor(): Promise<void> {
  renderWithProviders(<PlaybookEditor mode="edit" playbookId="pb-1" />)
  await screen.findByRole('button', { name: 'Publish version' })
}

function packageNames(): string[] {
  return screen.getAllByLabelText('Package name').map((input) => (input as HTMLInputElement).value)
}

beforeEach(() => {
  localStorage.clear()
  __resetDraftStorageForTests()
  vi.mocked(getPlaybook).mockResolvedValue(playbookResponse(1))
  vi.mocked(getGenerationStatus).mockResolvedValue({
    available: true,
    daily_limit: 5,
    used: 0,
    source: 'platform',
    model: 'gpt-4o-mini',
  })
})

afterEach(() => {
  vi.resetAllMocks()
})

describe('generating a draft', () => {
  it('renders nothing at all when the server has no provider', async () => {
    vi.mocked(getGenerationStatus).mockResolvedValue({
      available: false,
      daily_limit: 5,
      used: 0,
      source: 'platform',
      model: 'gpt-4o-mini',
    })
    await openEditor()

    await waitFor(() => expect(getGenerationStatus).toHaveBeenCalled())
    expect(screen.queryByLabelText('Description')).toBeNull()
  })

  it('sends the current steps to revise, replaces them, and restores them on undo', async () => {
    vi.mocked(postGenerate).mockResolvedValue(answer())
    await openEditor()

    await describeAndSubmit('also redis', 'Revise the draft')

    await waitFor(() => expect(packageNames()).toEqual(['nginx', 'redis-server']))
    expect(vi.mocked(postGenerate).mock.calls[0]?.[0]).toEqual({
      description: 'also redis',
      workspace_id: 'ws-personal',
      targets: ['ubuntu'],
      steps: [{ payload: { module: 'package', name: 'nginx', state: 'present' } }],
    })
    expect(screen.getByText('Port 22 stays open.')).toBeInTheDocument()
    expect(screen.getByText('4 of 5 left today')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Restore the previous draft' }))

    expect(packageNames()).toEqual(['nginx'])
  })

  it('starts a new playbook from nothing and takes the generated title only when none is typed', async () => {
    vi.mocked(postGenerate).mockResolvedValue(answer())
    renderWithProviders(<PlaybookEditor mode="create" />)
    await userEvent.click(await screen.findByRole('button', { name: /Describe it/ }))

    await describeAndSubmit('nginx and redis', 'Write a draft')

    await waitFor(() => expect(screen.getByLabelText('Title')).toHaveValue('Redis box'))
    expect(vi.mocked(postGenerate).mock.calls[0]?.[0]).not.toHaveProperty('steps')
  })

  it('sends nothing while a step is incomplete', async () => {
    await openEditor()
    await userEvent.clear(screen.getByLabelText('Package name'))

    await describeAndSubmit('also redis', 'Revise the draft')

    await screen.findByText(/Finish or remove the incomplete steps/)
    expect(postGenerate).not.toHaveBeenCalled()
  })

  it('loads an unpublishable draft and names the step each finding blames', async () => {
    vi.mocked(postGenerate).mockResolvedValue(
      answer({
        ok: false,
        findings: [{ field: 'steps.1.payload.name', code: 'SC2086', message: 'Double quote it.' }],
      }),
    )
    await openEditor()

    await describeAndSubmit('also redis', 'Revise the draft')

    await screen.findByText(/Draft ready, with 1 problem to fix/)
    expect(screen.getByText('Double quote it.').previousSibling).toHaveTextContent('Step 2')
    expect(packageNames()).toEqual(['nginx', 'redis-server'])
  })

  it('shows the model’s own reason for a refusal and keeps the draft', async () => {
    vi.mocked(postGenerate).mockRejectedValue(
      new ApiError({ status: 422, code: 'generation_refused', message: 'Not that.' }),
    )
    await openEditor()

    await describeAndSubmit('something bad', 'Revise the draft')

    await screen.findByText('The AI declined: Not that.')
    expect(packageNames()).toEqual(['nginx'])
  })

  it("asks the playbook's workspace, names its model and counts nothing on a workspace route", async () => {
    vi.mocked(getPlaybook).mockResolvedValue({ ...playbookResponse(1), workspace_id: 'ws-team' })
    vi.mocked(getGenerationStatus).mockResolvedValue({
      available: true,
      daily_limit: null,
      used: null,
      source: 'workspace',
      model: 'anthropic/claude-sonnet',
    })
    vi.mocked(postGenerate).mockResolvedValue(answer({ remaining: null }))

    await openEditor()
    await screen.findByText('Model: anthropic/claude-sonnet')
    expect(screen.queryByText(/left today/)).toBeNull()
    await describeAndSubmit('add redis', 'Revise the draft')

    await waitFor(() => expect(postGenerate).toHaveBeenCalled())
    expect(getGenerationStatus).toHaveBeenCalledWith('ws-team')
    expect(vi.mocked(postGenerate).mock.calls[0]?.[0].workspace_id).toBe('ws-team')
  })

  it("does not call a provider's rate limit the end of today's allowance", async () => {
    vi.mocked(postGenerate).mockRejectedValue(
      new ApiError({ status: 429, code: 'ai_rate_limited', message: 'slow' }),
    )

    await openEditor()
    await describeAndSubmit('add redis', 'Revise the draft')

    await screen.findByText(/AI provider is busy/)
    expect(screen.queryByText(/used up/)).toBeNull()
  })
})
