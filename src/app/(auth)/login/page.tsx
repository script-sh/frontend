import { Suspense } from 'react'
import { LoginForm } from '@/features/auth'
import { Skeleton } from '@/shared/ui/skeleton'

export default function LoginPage() {
  return (
    <Suspense fallback={<Skeleton width="100%" height={320} radius="medium" />}>
      <LoginForm />
    </Suspense>
  )
}
