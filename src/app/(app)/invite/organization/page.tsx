import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { OrganizationInvitationAccept } from '@/features/workspaces'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations()
  return { title: `${t('workspaces.organizationInvite.title')} · ${t('common.appName')}` }
}

export default async function OrganizationInvitePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>
}) {
  const { token } = await searchParams
  return <OrganizationInvitationAccept token={typeof token === 'string' ? token : ''} />
}
