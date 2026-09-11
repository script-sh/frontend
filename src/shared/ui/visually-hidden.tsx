import type { ComponentProps, ReactNode } from 'react'

export function VisuallyHidden(props: ComponentProps<'span'>): ReactNode {
  return (
    <span
      {...props}
      style={{
        position: 'absolute',
        width: 1,
        height: 1,
        padding: 0,
        margin: -1,
        overflow: 'hidden',
        clip: 'rect(0, 0, 0, 0)',
        whiteSpace: 'nowrap',
        border: 0,
      }}
    />
  )
}
