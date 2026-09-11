import { Suspense } from 'react'
import { ReactivateForm } from '@/features/auth'
import { Spinner } from '@/shared/ui/spinner'

export default function ReactivatePage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-8">
          <Spinner size={32} />
        </div>
      }
    >
      <ReactivateForm />
    </Suspense>
  )
}
