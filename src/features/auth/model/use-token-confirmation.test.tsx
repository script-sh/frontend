import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/shared/lib/http/api-error'
import { useTokenConfirmation } from './use-token-confirmation'

function failWith(status: number, code: string): ApiError {
  return new ApiError({ status, code, message: code, fields: [], retryAfterSeconds: null })
}

function confirm(token: string, submit: (token: string) => Promise<void>) {
  return renderHook(() => useTokenConfirmation({ token, submit }))
}

describe('confirming a one-time token', () => {
  it('sends one request for a token this document has already spent', async () => {
    const submit = vi.fn(() => Promise.resolve())

    const first = confirm('token-mounted-twice', submit)
    await waitFor(() => expect(first.result.current.phase).toBe('success'))
    first.unmount()
    confirm('token-mounted-twice', submit)

    await waitFor(() => expect(submit).toHaveBeenCalledTimes(1))
  })

  it('gives the token back when the failure did not consume it, so a retry can spend it', async () => {
    const submit = vi
      .fn<(token: string) => Promise<void>>()
      .mockRejectedValueOnce(failWith(503, 'service_unavailable'))
      .mockResolvedValueOnce(undefined)

    const { result } = confirm('token-the-server-dropped', submit)
    await waitFor(() => expect(result.current.phase).toBe('error'))

    act(() => {
      result.current.retry()
    })

    await waitFor(() => expect(result.current.phase).toBe('success'))
    expect(submit).toHaveBeenCalledTimes(2)
  })

  it('lets a fresh mount re-issue a request the server never answered', async () => {
    const submit = vi
      .fn<(token: string) => Promise<void>>()
      .mockRejectedValueOnce(failWith(503, 'service_unavailable'))
      .mockResolvedValueOnce(undefined)

    const first = confirm('token-worth-another-mount', submit)
    await waitFor(() => expect(first.result.current.phase).toBe('error'))
    first.unmount()

    const second = confirm('token-worth-another-mount', submit)

    await waitFor(() => expect(second.result.current.phase).toBe('success'))
    expect(submit).toHaveBeenCalledTimes(2)
  })

  it('keeps the token spent when the server answered about the token itself', async () => {
    const submit = vi.fn(() => Promise.reject(failWith(401, 'invalid_verification_token')))

    const { result } = confirm('token-the-server-rejected', submit)
    await waitFor(() => expect(result.current.phase).toBe('invalid'))

    act(() => {
      result.current.retry()
    })

    expect(submit).toHaveBeenCalledTimes(1)
  })
})
