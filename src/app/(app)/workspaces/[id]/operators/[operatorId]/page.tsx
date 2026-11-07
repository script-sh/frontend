import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { OperatorPage } from '@/features/operators'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations()
  return { title: `${t('operators.page.title')} · ${t('common.appName')}` }
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string; operatorId: string }>
}) {
  const { id, operatorId } = await params
  return (
    <div className="px-4 py-8 md:px-6 md:py-10">
      <OperatorPage workspaceId={id} operatorId={operatorId} />
    </div>
  )
}
