import { getTranslations } from 'next-intl/server'
import { routes } from '@/shared/config/routes'
import { Link } from '@/shared/i18n/navigation'

export default async function NotFound() {
  const t = await getTranslations('errors')
  const common = await getTranslations('common')

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-8 text-center">
      <p className="font-mono text-body-large text-fg-muted">{common('appName')}</p>
      <h1 className="text-title-medium">{t('pageNotFoundTitle')}</h1>
      <Link className="text-fg-accent" href={routes.home()}>
        {t('goHome')}
      </Link>
    </main>
  )
}
