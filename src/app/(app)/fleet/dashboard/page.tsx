import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { FleetDashboard } from '@/features/dashboard'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations()
  return { title: `${t('dashboard.title')} · ${t('common.appName')}` }
}

export default function FleetDashboardPage() {
  return <FleetDashboard />
}
