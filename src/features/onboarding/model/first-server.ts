export const TOKEN_HOURS = 1
export const TOKEN_SERVERS = 5

export function installCommand(origin: string, secret: string): string {
  return `curl -fsSL ${origin}/install.sh | sudo sh -s -- --token ${secret}`
}

export function manualCommand(origin: string, keyId: string, secret: string): string {
  return `printf '%s\\n' '${secret}' | sudo scriptsh agent install --server ${origin} --key-id ${keyId} --token-stdin`
}

export function isInstallScript(body: string): boolean {
  return body.startsWith('#!')
}

type Enrolled = { token: { id: number } | null; revoked_at: string | null }

export function arrivedMachine<T extends Enrolled>(
  machines: readonly T[] | undefined,
  tokenId: number,
): T | null {
  return (
    machines?.find((machine) => machine.token?.id === tokenId && machine.revoked_at === null) ??
    null
  )
}

export type FirstAction = 'firewall' | 'autoUpdates'

type ActionFacts = {
  services: readonly { name: string; active: boolean }[]
  packages: { manager: string; items: Record<string, string>; truncated: boolean } | null
}

const FIREWALLS: ReadonlySet<string> = new Set([
  'ufw',
  'firewalld',
  'nftables',
  'iptables',
  'netfilter-persistent',
  'shorewall',
])

const unitName = (name: string): string => name.replace(/\.service$/, '')

export function firstAction(facts: ActionFacts | null): FirstAction | null {
  if (facts === null) return null
  const services = Array.isArray(facts.services) ? facts.services : []
  if (
    services.length > 0 &&
    !services.some((service) => service.active && FIREWALLS.has(unitName(service.name)))
  ) {
    return 'firewall'
  }
  const packages = facts.packages
  if (
    packages !== null &&
    packages.manager === 'apt' &&
    !packages.truncated &&
    Object.keys(packages.items).length > 0 &&
    !('unattended-upgrades' in packages.items)
  ) {
    return 'autoUpdates'
  }
  return null
}
