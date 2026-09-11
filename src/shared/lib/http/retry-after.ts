export function readRetryAfter(response: Response): number | null {
  const header = response.headers.get('retry-after')
  if (header === null) return null

  const seconds = Number.parseInt(header, 10)
  if (Number.isNaN(seconds) || seconds < 0) return null
  return seconds
}
