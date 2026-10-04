const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000'
const HEALTH_TIMEOUT_MS = 3_000

export const apiUrl = API_URL

export async function requireMonolith(): Promise<void> {
  let response: Response
  try {
    response = await fetch(`${API_URL}/health`, {
      signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS),
    })
  } catch (cause) {
    throw new Error(
      `The monolith is not answering at ${API_URL}. Start it with "cd ../monolith && make up". (${String(cause)})`,
    )
  }
  if (!response.ok) {
    throw new Error(`The monolith answered ${response.status} at ${API_URL}/health.`)
  }
}
