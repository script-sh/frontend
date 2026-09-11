import { Suspense } from 'react'
import { ResetPasswordForm } from '@/features/auth'
import { Skeleton } from '@/shared/ui/skeleton'

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<Skeleton width="100%" height={260} radius="medium" />}>
      <ResetPasswordForm />
    </Suspense>
  )
}
