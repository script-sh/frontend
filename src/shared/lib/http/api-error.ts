export type FieldIssue = { field: string; code: string; message: string }

export type ErrorDetails = { expected?: string | undefined }

export type ApiErrorInit = {
  status: number
  code: string
  message: string
  fields?: FieldIssue[]
  details?: ErrorDetails | null
  retryAfterSeconds?: number | null
  requestId?: string | null
}

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly fields: readonly FieldIssue[]
  readonly details: ErrorDetails | null
  readonly retryAfterSeconds: number | null
  readonly requestId: string | null
  readonly isApiError = true as const

  constructor(init: ApiErrorInit) {
    super(init.message)
    this.name = 'ApiError'
    this.status = init.status
    this.code = init.code
    this.fields = init.fields ?? []
    this.details = init.details ?? null
    this.retryAfterSeconds = init.retryAfterSeconds ?? null
    this.requestId = init.requestId ?? null
  }

  fieldMap(): Readonly<Record<string, FieldIssue>> {
    const map: Record<string, FieldIssue> = {}
    for (const issue of this.fields) {
      map[issue.field] = issue
    }
    return map
  }

  static is(value: unknown): value is ApiError {
    return (
      typeof value === 'object' &&
      value !== null &&
      'isApiError' in value &&
      (value as { isApiError: unknown }).isApiError === true
    )
  }
}
