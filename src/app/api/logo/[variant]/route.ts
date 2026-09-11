import { isLogoVariant, readLogoObject } from '@/shared/lib/storage/logo-object'

const CACHE_CONTROL = 'public, max-age=300, s-maxage=86400, stale-while-revalidate=604800'

export async function GET(
  request: Request,
  context: { params: Promise<{ variant: string }> },
): Promise<Response> {
  const { variant } = await context.params
  if (!isLogoVariant(variant)) {
    return new Response(null, { status: 404 })
  }

  const logo = await readLogoObject(variant).catch(() => null)
  if (logo === null) {
    return new Response(null, { status: 502 })
  }

  const etag = `"${logo.etag}"`
  if (request.headers.get('if-none-match') === etag) {
    return new Response(null, {
      status: 304,
      headers: { ETag: etag, 'Cache-Control': CACHE_CONTROL },
    })
  }

  return new Response(new Uint8Array(logo.body), {
    headers: {
      'Content-Type': logo.contentType,
      'Cache-Control': CACHE_CONTROL,
      ETag: etag,
    },
  })
}
