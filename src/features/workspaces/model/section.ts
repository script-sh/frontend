import { type Href, routes } from '@/shared/config/routes'

export function sectionAfterSwitch(pathname: string, workspaceId: string): Href | null {
  const [first] = pathname.split('/').filter((part) => part !== '')
  switch (first) {
    case 'playbooks':
      return routes.playbooks()
    case 'fleet':
      return routes.fleet()
    case 'requests':
      return routes.requests()
    case 'workspaces':
      return routes.workspace(workspaceId)
    case 'explore':
    case 'settings':
      return null
    default:
      return routes.home()
  }
}
