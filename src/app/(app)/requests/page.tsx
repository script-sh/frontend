import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { RequestList } from '@/features/change-requests'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations()
  return { title: `${t('changeRequests.list.title')} · ${t('common.appName')}` }
}

export default async function RequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string; page?: string }>
}) {
  const { state, page } = await searchParams
  const number = Number(page)
  return (
    <RequestList all={state === 'all'} page={Number.isInteger(number) && number > 1 ? number : 1} />
  )
}
