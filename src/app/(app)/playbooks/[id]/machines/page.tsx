import { legacyPlaybookTab } from '@/shared/config/routes'
import { redirect } from '@/shared/i18n/navigation'

export default async function LegacyPlaybookTabPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  redirect(legacyPlaybookTab(id, 'machines'))
}
