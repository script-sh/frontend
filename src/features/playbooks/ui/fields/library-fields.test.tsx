import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { emptyPayload, type StepModule, type StepPayloadDraft } from '../../model/step-draft'
import { renderWithProviders } from '../test-harness'
import { DownloadFields } from './download-fields'
import { FileFields } from './file-fields'
import { LineInFileFields } from './line-in-file-fields'
import { ServiceFields } from './service-fields'
import { SysctlFields } from './sysctl-fields'
import { UserFields } from './user-fields'

function draft<M extends StepModule>(module: M): Extract<StepPayloadDraft, { module: M }> {
  const payload = emptyPayload(module)
  if (payload.module !== module) throw new Error(`no empty ${module}`)
  return payload as Extract<StepPayloadDraft, { module: M }>
}

const noError = (): undefined => undefined
const ignore = (): void => undefined

describe('library step fields', () => {
  it('ties every text field to its label, so it can be found and announced by name', () => {
    renderWithProviders(
      <>
        <FileFields payload={draft('file')} errorFor={noError} onPatch={ignore} />
        <LineInFileFields payload={draft('line_in_file')} errorFor={noError} onPatch={ignore} />
        <ServiceFields payload={draft('service')} errorFor={noError} onPatch={ignore} />
        <UserFields payload={draft('user')} errorFor={noError} onPatch={ignore} />
        <DownloadFields payload={draft('download')} errorFor={noError} onPatch={ignore} />
        <SysctlFields payload={draft('sysctl')} errorFor={noError} onPatch={ignore} />
      </>,
    )

    for (const label of [
      'Content',
      'Line',
      'Service name',
      'User name',
      'Groups',
      'URL',
      'SHA-256 checksum',
      'Key',
      'Value',
    ]) {
      expect(screen.getByLabelText(label)).toBeInTheDocument()
    }
    expect(screen.getAllByLabelText('Path')).toHaveLength(3)
  })

  it('says the placeholder syntax out loud instead of rendering a message key', () => {
    renderWithProviders(<FileFields payload={draft('file')} errorFor={noError} onPatch={ignore} />)

    expect(screen.getByText(/\$\{NAME\} is not expanded here/)).toBeInTheDocument()
  })
})
