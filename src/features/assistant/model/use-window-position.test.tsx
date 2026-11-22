import { fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { useWindowPosition } from './use-window-position'

function Harness(): ReactNode {
  const { position, handle } = useWindowPosition()
  return (
    <div>
      <output>{`${position.x},${position.y}`}</output>
      <div data-testid="header" {...handle}>
        {createPortal(<button type="button">in a portal</button>, document.body)}
      </div>
    </div>
  )
}

afterEach(() => localStorage.clear())

describe('dragging the window', () => {
  it('starts only from the header itself, not from a menu portalled out of it', () => {
    render(<Harness />)
    const start = screen.getByRole('status').textContent

    const portalled = screen.getByRole('button', { name: 'in a portal' })
    fireEvent.pointerDown(portalled, { button: 0, clientX: 10, clientY: 10 })
    fireEvent.pointerMove(portalled, { clientX: 300, clientY: 300 })
    fireEvent.pointerUp(portalled, { clientX: 300, clientY: 300 })
    expect(screen.getByRole('status').textContent).toBe(start)

    const header = screen.getByTestId('header')
    fireEvent.pointerDown(header, { button: 0, clientX: 500, clientY: 500 })
    fireEvent.pointerMove(header, { clientX: 400, clientY: 400 })
    expect(screen.getByRole('status').textContent).not.toBe(start)
  })
})
