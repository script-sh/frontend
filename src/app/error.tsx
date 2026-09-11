'use client'

import { useTranslations } from 'next-intl'
import { useEffect } from 'react'
import { routes } from '@/shared/config/routes'
import { Link } from '@/shared/i18n/navigation'

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const t = useTranslations('errors')

  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="text-title-medium">{t('boundaryTitle')}</h1>
      {error.digest ? (
        <p className="text-body-small text-fg-muted">
          {t('requestIdLabel')}: <code className="font-mono">{error.digest}</code>
        </p>
      ) : null}
      <div className="flex gap-4">
        <button type="button" onClick={reset}>
          {t('tryAgain')}
        </button>
        <Link className="text-fg-accent" href={routes.home()}>
          {t('goHome')}
        </Link>
      </div>
    </main>
  )
}
