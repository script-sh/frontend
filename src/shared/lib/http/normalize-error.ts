import { z } from 'zod'
import { ApiError, type FieldIssue } from './api-error'
import { readRetryAfter } from './retry-after'

const fieldIssueSchema = z.object({
  field: z.string(),
  code: z.string(),
  message: z.string(),
})

const detailsSchema = z.object({ expected: z.string().optional() }).nullable().catch(null)

const errorEnvelopeSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    fields: z.array(fieldIssueSchema).optional(),
    details: detailsSchema.optional(),
  }),
})

const validationDetailSchema = z.object({
  detail: z.array(
    z.object({
      loc: z.array(z.union([z.string(), z.number()])),
      msg: z.string(),
      type: z.string(),
    }),
  ),
})

const plainDetailSchema = z.object({ detail: z.string() })

export async function normalizeError(response: Response): Promise<ApiError> {
  const requestId = response.headers.get('x-request-id')
  const retryAfterSeconds = readRetryAfter(response)

  let body: unknown
  try {
    body = await response.json()
  } catch {
    return new ApiError({
      status: response.status,
      code: 'malformed_response',
      message: '',
      retryAfterSeconds,
      requestId,
    })
  }

  const envelope = errorEnvelopeSchema.safeParse(body)
  if (envelope.success) {
    return new ApiError({
      status: response.status,
      code: envelope.data.error.code,
      message: envelope.data.error.message,
      ...(envelope.data.error.fields !== undefined ? { fields: envelope.data.error.fields } : {}),
      details: envelope.data.error.details ?? null,
      retryAfterSeconds,
      requestId,
    })
  }

  const validation = validationDetailSchema.safeParse(body)
  if (validation.success) {
    const fields: FieldIssue[] = validation.data.detail.map((issue) => ({
      field: issue.loc.slice(1).join('.'),
      code: issue.type,
      message: issue.msg,
    }))
    return new ApiError({
      status: response.status,
      code: 'validation_error',
      message: fields[0]?.message ?? '',
      fields,
      retryAfterSeconds,
      requestId,
    })
  }

  const plain = plainDetailSchema.safeParse(body)
  if (plain.success) {
    return new ApiError({
      status: response.status,
      code: 'bad_request',
      message: plain.data.detail,
      retryAfterSeconds,
      requestId,
    })
  }

  return new ApiError({
    status: response.status,
    code: 'malformed_response',
    message: '',
    retryAfterSeconds,
    requestId,
  })
}

export function normalizeThrown(cause: unknown): ApiError {
  if (cause instanceof DOMException && cause.name === 'AbortError') {
    return new ApiError({ status: 0, code: 'timeout', message: '' })
  }
  return new ApiError({ status: 0, code: 'network', message: '' })
}
