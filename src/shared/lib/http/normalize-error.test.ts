import { describe, expect, it } from 'vitest'
import { normalizeError, normalizeThrown } from './normalize-error'

const responseWith = (body: string, status = 400) =>
  new Response(body, { status, headers: { 'content-type': 'application/json' } })

describe('normalizeError', () => {
  it('survives a body it cannot parse and keeps the status', async () => {
    const empty = await normalizeError(new Response(null, { status: 502 }))
    const garbage = await normalizeError(responseWith('<html>gateway</html>', 502))

    expect(empty.code).toBe('malformed_response')
    expect(empty.status).toBe(502)
    expect(garbage.code).toBe('malformed_response')
    expect(garbage.status).toBe(502)
  })

  it('distinguishes a transport failure from a credential failure', () => {
    const network = normalizeThrown(new TypeError('Failed to fetch'))
    const timeout = normalizeThrown(new DOMException('aborted', 'AbortError'))

    expect(network.code).toBe('network')
    expect(timeout.code).toBe('timeout')
    expect(network.status).toBe(0)
    expect(timeout.status).toBe(0)
    expect([network.code, timeout.code]).not.toContain('invalid_credentials')
  })

  it('reports field issues only when the server blamed a field', async () => {
    const blameless = await normalizeError(
      responseWith(
        JSON.stringify({ error: { code: 'invalid_credentials', message: 'Invalid.' } }),
        401,
      ),
    )
    const blamed = await normalizeError(
      responseWith(
        JSON.stringify({
          error: {
            code: 'validation_error',
            message: 'Some fields are invalid.',
            fields: [{ field: 'password', code: 'string_too_short', message: 'too short' }],
          },
        }),
        422,
      ),
    )

    expect(blameless.fields).toHaveLength(0)
    expect(blamed.fieldMap().password?.code).toBe('string_too_short')
  })

  it('carries the phrase a refused approval expects, and survives details of another shape', async () => {
    const refused = await normalizeError(
      responseWith(
        JSON.stringify({
          error: {
            code: 'confirmation_required',
            message: 'Type the phrase.',
            details: { expected: '7 machines' },
          },
        }),
        409,
      ),
    )
    const odd = await normalizeError(
      responseWith(
        JSON.stringify({ error: { code: 'conflict', message: 'x', details: { expected: 7 } } }),
        409,
      ),
    )

    expect(refused.details?.expected).toBe('7 machines')
    expect(odd.code).toBe('conflict')
    expect(odd.details?.expected).toBeUndefined()
  })
})
