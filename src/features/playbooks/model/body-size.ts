import { MAX_REQUEST_BYTES } from '@/shared/config/constants'

export function requestByteLength(body: unknown): number {
  return new TextEncoder().encode(JSON.stringify(body)).length
}

export function exceedsBodyLimit(body: unknown): boolean {
  return requestByteLength(body) > MAX_REQUEST_BYTES
}
