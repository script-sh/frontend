import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'
import { __resetRefreshLockForTests } from '@/shared/lib/http/refresh-lock'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  __resetRefreshLockForTests()
})
