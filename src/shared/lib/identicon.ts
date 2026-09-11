const FNV_OFFSET_BASIS = 0x811c9dc5
const FNV_PRIME = 0x01000193
const AVATAR_COLOR_COUNT = 8
const GRID_SIZE = 5
const HALF_WIDTH = 3

function fnv1aHash(seed: string): number {
  let hash = FNV_OFFSET_BASIS
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i)
    hash = Math.imul(hash, FNV_PRIME)
  }
  return hash >>> 0
}

export function identiconCells(seed: string): { cells: readonly boolean[]; colorIndex: number } {
  const hash = fnv1aHash(seed)
  const colorIndex = hash % AVATAR_COLOR_COUNT
  const cells: boolean[] = new Array(GRID_SIZE * GRID_SIZE).fill(false)

  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < HALF_WIDTH; col++) {
      const bitIndex = row * HALF_WIDTH + col
      const filled = ((hash >>> bitIndex) & 1) === 1
      cells[row * GRID_SIZE + col] = filled
      cells[row * GRID_SIZE + (GRID_SIZE - 1 - col)] = filled
    }
  }

  return { cells, colorIndex }
}
