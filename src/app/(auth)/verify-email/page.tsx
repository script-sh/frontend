import { Suspense } from 'react'
import { VerifyEmailForm } from '@/features/auth'
import { Spinner } from '@/shared/ui/spinner'

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-8">
          <Spinner size={32} />
        </div>
      }
    >
      <VerifyEmailForm />
    </Suspense>
  )
}
