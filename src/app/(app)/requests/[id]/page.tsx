import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { RequestDetail } from '@/features/change-requests'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations()
  return { title: `${t('changeRequests.detail.title')} · ${t('common.appName')}` }
}

export default async function RequestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <RequestDetail id={id} />
}
