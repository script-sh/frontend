import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { MachinePage as MachineView } from '@/widgets/machine-page'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations()
  return { title: `${t('fleet.machine')} · ${t('common.appName')}` }
}

export default async function MachinePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <MachineView id={id} />
}
