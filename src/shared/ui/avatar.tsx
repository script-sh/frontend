import type { ReactNode } from 'react'
import { identiconCells } from '@/shared/lib/identicon'

export type AvatarProps = { seed: string; size?: 20 | 32 | 48 | 96; alt?: string }

const GRID_SIZE = 5
const AVATAR_COLOR_VAR: readonly string[] = [
  'var(--avatar-1)',
  'var(--avatar-2)',
  'var(--avatar-3)',
  'var(--avatar-4)',
  'var(--avatar-5)',
  'var(--avatar-6)',
  'var(--avatar-7)',
  'var(--avatar-8)',
]

export function Avatar({ seed, size = 32, alt = '' }: AvatarProps): ReactNode {
  const { cells, colorIndex } = identiconCells(seed)
  const color = AVATAR_COLOR_VAR[colorIndex] ?? AVATAR_COLOR_VAR[0]
  const cellSize = size / GRID_SIZE

  const filledCells = cells
    .map((filled, index) => ({
      filled,
      row: Math.floor(index / GRID_SIZE),
      col: index % GRID_SIZE,
    }))
    .filter((cell) => cell.filled)

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : 'true'}
      className="rounded-full"
      style={{ backgroundColor: 'var(--bgColor-muted)' }}
    >
      {filledCells.map((cell) => (
        <rect
          key={`${cell.row}-${cell.col}`}
          x={cell.col * cellSize}
          y={cell.row * cellSize}
          width={cellSize}
          height={cellSize}
          fill={color}
        />
      ))}
    </svg>
  )
}
