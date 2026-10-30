import { getTranslations } from 'next-intl/server'
import type { ReactNode } from 'react'
import { PreferencesFooter } from '@/features/preferences'
import { routes } from '@/shared/config/routes'
import { BrandMark } from '@/shared/ui/brand-mark'
import { Link } from '@/shared/ui/link'
import { AuthShowcase } from '@/widgets/auth-showcase'

export default async function AuthLayout({ children }: { children: ReactNode }) {
  const t = await getTranslations('common')

  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="relative flex min-h-dvh flex-col px-6 py-6 sm:px-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-72 lg:hidden"
          style={{ backgroundImage: 'var(--brand-glow)' }}
        />
        <Link
          href={routes.home()}
          variant="plain"
          className="relative flex w-fit items-center gap-2.5"
        >
          <BrandMark size={28} />
          <span className="font-mono text-body-large text-weight-semibold tracking-tight">
            {t('appName')}
          </span>
        </Link>
        <div className="relative flex flex-1 items-center justify-center py-12">
          <div className="w-full max-w-[var(--auth-card-width)]">{children}</div>
        </div>
        <PreferencesFooter />
      </div>
      <AuthShowcase />
    </div>
  )
}
