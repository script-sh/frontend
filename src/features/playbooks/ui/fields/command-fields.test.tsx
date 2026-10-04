import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { type ReactNode, useEffect, useState } from 'react'
import { describe, expect, it } from 'vitest'
import { type CommandDraft, newArgvDraft, removeArgv, setArgvValue } from '../../model/step-draft'
import { renderWithProviders } from '../test-harness'
import { CommandFields } from './command-fields'

function Harness({ onReady }: { onReady(removeAt: (index: number) => void): void }): ReactNode {
  const [payload, setPayload] = useState<CommandDraft>({
    module: 'command',
    argv: [
      newArgvDraft('systemctl'),
      newArgvDraft('one'),
      newArgvDraft('two'),
      newArgvDraft('three'),
    ],
  })

  useEffect(() => {
    onReady((index) => setPayload((current) => removeArgv(current, current.argv[index]?.key ?? '')))
  }, [onReady])

  return (
    <CommandFields
      payload={payload}
      errorFor={() => undefined}
      onArgvValue={(argvKey, value) =>
        setPayload((current) => setArgvValue(current, argvKey, value))
      }
      onAddArgv={() =>
        setPayload((current) => ({ module: 'command', argv: [...current.argv, newArgvDraft()] }))
      }
      onRemoveArgv={(argvKey) => setPayload((current) => removeArgv(current, argvKey))}
    />
  )
}

describe('CommandFields argument identity', () => {
  it('keeps the typed-into node, its value and its caret when a sibling is removed', async () => {
    let removeAt: (index: number) => void = () => undefined
    renderWithProviders(<Harness onReady={(remove) => (removeAt = remove)} />)

    const second = screen.getByLabelText('Argument 2')
    await userEvent.clear(second)
    await userEvent.type(second, 'distinguishing')
    expect(second).toBe(document.activeElement)

    act(() => removeAt(1))

    expect(second).toHaveValue('distinguishing')
    expect(second).toBe(document.activeElement)
  })
})
