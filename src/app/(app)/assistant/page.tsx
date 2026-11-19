import { routes } from '@/shared/config/routes'
import { redirect } from '@/shared/i18n/navigation'

export default function AssistantIndexPage() {
  redirect(routes.home())
}
