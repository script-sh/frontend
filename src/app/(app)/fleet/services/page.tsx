import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { ServiceMap } from '@/features/service-map'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations()
  return { title: `${t('serviceMap.title')} · ${t('common.appName')}` }
}

export default function FleetServicesPage() {
  return <ServiceMap />
}
