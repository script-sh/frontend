import { getTranslations } from 'next-intl/server'
import type { ReactNode } from 'react'
import { PreferencesFooter } from '@/features/preferences'
import { Logo } from '@/shared/ui/logo'

export default async function AuthLayout({ children }: { children: ReactNode }) {
  const t = await getTranslations('common')

  return (
    <div className="flex min-h-dvh flex-col px-4">
      <div className="flex flex-1 flex-col items-center justify-center py-12">
        <Logo className="mb-6" alt={t('appName')} />
        <div className="w-full max-w-[var(--auth-card-width)]">{children}</div>
      </div>
      <PreferencesFooter />
    </div>
  )
}
