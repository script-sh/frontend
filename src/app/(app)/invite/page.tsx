import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { InvitationAccept } from '@/features/workspaces'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations()
  return { title: `${t('workspaces.invite.title')} · ${t('common.appName')}` }
}

export default async function InvitePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>
}) {
  const { token } = await searchParams
  return <InvitationAccept token={typeof token === 'string' ? token : ''} />
}
