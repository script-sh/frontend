import { describe, expect, it } from 'vitest'
import { consoleDestination, managesOrganization } from './console-handoff'

const CONSOLE = 'https://console.script.sh'

describe('consoleDestination', () => {
  it('adds the wanted page to the fragment and keeps the code and organisation', () => {
    const url = consoleDestination(
      `${CONSOLE}/handoff#code=abc&org=o1`,
      CONSOLE,
      '/new-organization',
    )
    expect(url).not.toBeNull()
    const fragment = new URLSearchParams(new URL(url ?? '').hash.slice(1))
    expect(fragment.get('code')).toBe('abc')
    expect(fragment.get('org')).toBe('o1')
    expect(fragment.get('next')).toBe('/new-organization')
  })

  it('leaves the address alone when no page is asked for', () => {
    expect(consoleDestination(`${CONSOLE}/handoff#code=abc`, CONSOLE, null)).toBe(
      `${CONSOLE}/handoff#code=abc`,
    )
  })

  it('refuses an address on another origin, so a handoff code is never sent elsewhere', () => {
    expect(consoleDestination('https://evil.example/handoff#code=abc', CONSOLE, null)).toBeNull()
    expect(
      consoleDestination('https://console.script.sh.evil.example/h#code=a', CONSOLE, null),
    ).toBeNull()
  })

  it('refuses everything when Console is not configured or the address is not a URL', () => {
    expect(consoleDestination(`${CONSOLE}/handoff#code=abc`, null, null)).toBeNull()
    expect(consoleDestination('not a url', CONSOLE, null)).toBeNull()
  })
})

describe('managesOrganization', () => {
  it('is true for owners and admins only, and false for a missing role', () => {
    expect(managesOrganization('owner')).toBe(true)
    expect(managesOrganization('admin')).toBe(true)
    expect(managesOrganization('member')).toBe(false)
    expect(managesOrganization(null)).toBe(false)
  })
})
