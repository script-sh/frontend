import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { FleetMap } from '@/features/fleet-map'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations()
  return { title: `${t('fleetMap.title')} · ${t('common.appName')}` }
}

export default function FleetMapPage() {
  return <FleetMap />
}
