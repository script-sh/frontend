import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getPlaybook } from '../api/get-playbook'
import { getVersionScript } from '../api/get-script'
import { getTarget } from '../api/get-target'
import { playbookResponse } from '../model/draft-fixtures'
import { PlaybookScript } from './playbook-script'
import { renderWithProviders } from './test-harness'

vi.mock('../api/get-playbook', () => ({ getPlaybook: vi.fn() }))
vi.mock('../api/get-script', () => ({ getVersionScript: vi.fn() }))
vi.mock('../api/get-target', () => ({ getTarget: vi.fn() }))

beforeEach(() => {
  vi.mocked(getPlaybook).mockResolvedValue(playbookResponse(1))
  vi.mocked(getVersionScript).mockResolvedValue({
    script: '#!/usr/bin/env bash\necho stored\n',
    content_hash: 'a'.repeat(64),
    byte_size: 31,
    compiler_version: 5,
    gate_version: '0.10.0',
    created_at: '2026-01-01T00:00:00Z',
  })
})

afterEach(() => {
  vi.resetAllMocks()
})

describe('the script tab across targets', () => {
  it('shows the stored script first and asks for another target only when it is picked', async () => {
    vi.mocked(getTarget).mockResolvedValue({
      target: 'dockerfile',
      ok: true,
      content: '# syntax=docker/dockerfile:1\nFROM ubuntu:24.04\n',
      filename: 'Dockerfile',
      media_type: 'text/plain',
      findings: [],
    })
    renderWithProviders(<PlaybookScript playbookId="pb-1" />)

    expect(await screen.findByText('echo stored')).toBeInTheDocument()
    expect(getTarget).not.toHaveBeenCalled()

    await userEvent.click(screen.getByRole('radio', { name: 'Dockerfile' }))

    expect(await screen.findByText('FROM ubuntu:24.04')).toBeInTheDocument()
    expect(screen.getByText('Dockerfile', { selector: 'span' })).toBeInTheDocument()
    expect(getTarget).toHaveBeenCalledExactlyOnceWith('v-1', 'dockerfile')
  })

  it('offers nothing to copy when a target is unavailable and names the steps that block it', async () => {
    vi.mocked(getTarget).mockResolvedValue({
      target: 'dockerfile',
      ok: false,
      content: null,
      filename: 'Dockerfile',
      media_type: 'text/plain',
      findings: [
        { field: 'steps.1', code: 'not_in_an_image', message: 'A service cannot be started.' },
      ],
    })
    renderWithProviders(<PlaybookScript playbookId="pb-1" />)
    await screen.findByText('echo stored')

    await userEvent.click(screen.getByRole('radio', { name: 'Dockerfile' }))

    const message = await screen.findByText('A service cannot be started.')
    expect(message.previousSibling).toHaveTextContent('Step 2')
    expect(screen.queryByRole('button', { name: /^Copy / })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Download' })).toBeNull()
  })

  it('asks for cloud-init by its own name and shows its document', async () => {
    vi.mocked(getTarget).mockResolvedValue({
      target: 'cloud-init',
      ok: true,
      content: '#cloud-config\nruncmd:\n- - bash\n',
      filename: 'cloud-init-v1.yaml',
      media_type: 'text/cloud-config',
      findings: [],
    })
    renderWithProviders(<PlaybookScript playbookId="pb-1" />)
    await screen.findByText('echo stored')

    await userEvent.click(screen.getByRole('radio', { name: 'cloud-init' }))

    expect(await screen.findByText('#cloud-config')).toBeInTheDocument()
    expect(getTarget).toHaveBeenCalledExactlyOnceWith('v-1', 'cloud-init')
  })
})
