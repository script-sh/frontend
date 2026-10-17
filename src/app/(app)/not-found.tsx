import { getTranslations } from 'next-intl/server'
import { routes } from '@/shared/config/routes'
import { Link } from '@/shared/ui/link'

export default async function AppNotFound() {
  const t = await getTranslations('errors')

  return (
    <div className="flex flex-col items-center justify-center gap-4 px-4 py-24 text-center">
      <h1 className="text-title-medium">{t('pageNotFoundTitle')}</h1>
      <Link href={routes.home()}>{t('goHome')}</Link>
    </div>
  )
}
