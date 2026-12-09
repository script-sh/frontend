import { describe, expect, it } from 'vitest'
import { routes } from '@/shared/config/routes'
import { sectionAfterSwitch } from './section'

const NEXT = '92c9e68e-fdc3-43d2-a091-be3b701dd244'

describe('sectionAfterSwitch', () => {
  it('drops an id that belongs to the namespace being left', () => {
    expect(sectionAfterSwitch('/playbooks/0b1c/versions/7', NEXT)).toBe(routes.playbooks())
    expect(sectionAfterSwitch('/fleet/3f9e', NEXT)).toBe(routes.fleet())
    expect(sectionAfterSwitch('/requests/01a2', NEXT)).toBe(routes.requests())
  })

  it('moves namespace settings, operators included, to the new namespace', () => {
    expect(sectionAfterSwitch('/workspaces/old/operators/x', NEXT)).toBe(routes.workspace(NEXT))
  })

  it('keeps pages that belong to no namespace and sends a chat home', () => {
    expect(sectionAfterSwitch('/explore/abc', NEXT)).toBeNull()
    expect(sectionAfterSwitch('/settings', NEXT)).toBeNull()
    expect(sectionAfterSwitch('/assistant/01a2', NEXT)).toBe(routes.home())
  })
})
