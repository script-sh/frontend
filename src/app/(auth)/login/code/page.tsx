import { Suspense } from 'react'
import { LoginCodeForm } from '@/features/auth'
import { Skeleton } from '@/shared/ui/skeleton'

export default function LoginCodePage() {
  return (
    <Suspense fallback={<Skeleton width="100%" height={320} radius="medium" />}>
      <LoginCodeForm />
    </Suspense>
  )
}
