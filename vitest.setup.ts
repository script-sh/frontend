import '@testing-library/jest-dom/vitest'
import * as webStreams from 'node:stream/web'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'
import { __resetRefreshLockForTests } from '@/shared/lib/http/refresh-lock'

for (const name of [
  'ReadableStream',
  'WritableStream',
  'TransformStream',
  'TextDecoderStream',
] as const) {
  if (!(name in globalThis)) Object.assign(globalThis, { [name]: webStreams[name] })
}

if (typeof window !== 'undefined' && window.matchMedia === undefined) {
  window.matchMedia = (query: string): MediaQueryList =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    }) as MediaQueryList
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  __resetRefreshLockForTests()
})
