import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { isOAuthProvider, OAuthReturn } from '@/features/auth'
import { Skeleton } from '@/shared/ui/skeleton'

export default async function OAuthReturnPage({
  params,
}: {
  params: Promise<{ provider: string }>
}) {
  const { provider } = await params
  if (!isOAuthProvider(provider)) notFound()
  return (
    <Suspense fallback={<Skeleton width="100%" height={200} radius="medium" />}>
      <OAuthReturn provider={provider} />
    </Suspense>
  )
}
