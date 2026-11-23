import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { FirstServer } from '@/widgets/first-server'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations()
  return { title: `${t('onboarding.connect.title')} · ${t('common.appName')}` }
}

export default function ConnectPage() {
  return <FirstServer />
}
