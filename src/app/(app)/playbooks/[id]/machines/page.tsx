import { routes } from '@/shared/config/routes'
import { redirect } from '@/shared/i18n/navigation'

export default async function PlaybookMachinesPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  redirect(routes.playbookActivity(id))
}
