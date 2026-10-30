import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { emptyPayload, type StepModule, type StepPayloadDraft } from '../../model/step-draft'
import { renderWithProviders } from '../test-harness'
import { AssertFields } from './assert-fields'
import { CronFields } from './cron-fields'
import { DownloadFields } from './download-fields'
import { FileFields } from './file-fields'
import { GroupFields } from './group-fields'
import { LineInFileFields } from './line-in-file-fields'
import { ServiceFields } from './service-fields'
import { SysctlFields } from './sysctl-fields'
import { TemplateFields } from './template-fields'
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
        <GroupFields payload={draft('group')} errorFor={noError} onPatch={ignore} />
        <AssertFields payload={draft('assert')} errorFor={noError} onPatch={ignore} />
        <CronFields payload={draft('cron')} errorFor={noError} onPatch={ignore} />
        <TemplateFields payload={draft('template')} errorFor={noError} onPatch={ignore} />
      </>,
    )

    for (const label of [
      'Line',
      'Service name',
      'User name',
      'Groups',
      'URL',
      'SHA-256 checksum',
      'Key',
      'Value',
      'Group name',
      'Architectures',
      'Required commands',
      'Memory, MB',
      'Job name',
      'Schedule',
      'Command',
    ]) {
      expect(screen.getByLabelText(label)).toBeInTheDocument()
    }
    expect(screen.getAllByLabelText('Path')).toHaveLength(4)
    expect(screen.getAllByLabelText('Content')).toHaveLength(2)
  })

  it('says the placeholder syntax out loud instead of rendering a message key', () => {
    renderWithProviders(<FileFields payload={draft('file')} errorFor={noError} onPatch={ignore} />)

    expect(screen.getByText(/\$\{NAME\} is not expanded here/)).toBeInTheDocument()
  })
})
