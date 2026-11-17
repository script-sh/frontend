import { describe, expect, it } from 'vitest'
import { apiPaths } from './api-paths'

describe('assistant paths', () => {
  it('encodes the offset of the paging cursor, whose + would otherwise arrive as a space', () => {
    const path = apiPaths.assistantSessions('w', {
      limit: 30,
      before: '2026-11-17T10:00:00+00:00',
    })
    expect(path).toContain('before=2026-11-17T10%3A00%3A00%2B00%3A00')
    expect(path).not.toContain('+00')
  })
})
