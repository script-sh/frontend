import { env } from '@/shared/config/env'

export type PullTarget =
  | { kind: 'pinned'; versionId: string }
  | { kind: 'latest'; playbookId: string }

export type CommandOptions = { report: boolean; sudo?: boolean }

const ROOT_MODULES: ReadonlySet<string> = new Set(['package', 'service', 'user', 'group', 'sysctl'])

export function needsRoot(modules: readonly string[]): boolean {
  return modules.some((module) => ROOT_MODULES.has(module))
}

const TOKEN_HEADER = ' -H "Authorization: Bearer $SCRIPTSH_TOKEN"'

export function pullUrl(target: PullTarget): string {
  const id = target.kind === 'pinned' ? target.versionId : target.playbookId
  return `${env.pullBase}/${encodeURIComponent(id)}`
}

function shell(options: CommandOptions, forwardToken: boolean): string {
  const sudo = options.sudo === true ? 'sudo ' : ''
  if (!options.report) return `${sudo}bash`
  const token = forwardToken ? ' SCRIPTSH_TOKEN="$SCRIPTSH_TOKEN"' : ''
  return `${sudo}SCRIPTSH_REPORT=${env.apiUrl}${token} bash`
}

export function pullCommand(
  target: PullTarget,
  options: CommandOptions = { report: false },
): string {
  return `curl -fsSL ${pullUrl(target)} | ${shell(options, false)}`
}

export function pullCommandWithToken(
  target: PullTarget,
  options: CommandOptions = { report: false },
): string {
  return `curl -fsSL${TOKEN_HEADER} ${pullUrl(target)} | ${shell(options, true)}`
}

export function checkCommand(target: PullTarget, options: { token: boolean }): string {
  const header = options.token ? TOKEN_HEADER : ''
  const token = options.token ? ' SCRIPTSH_TOKEN="$SCRIPTSH_TOKEN"' : ''
  return `curl -fsSL${header} ${pullUrl(target)} | SCRIPTSH_CHECK=1 SCRIPTSH_REPORT=${env.apiUrl}${token} bash`
}

export function verifiedCommand(
  target: PullTarget,
  publicKey: string,
  options: CommandOptions & { token: boolean },
): string {
  const url = pullUrl(target)
  const header = options.token ? TOKEN_HEADER : ''
  return [
    'd=$(mktemp -d)',
    `curl -fsSL${header} ${url}/signature -o "$d/s.minisig"`,
    `curl -fsSL${header} ${url} -o "$d/s.sh"`,
    `minisign -Vqm "$d/s.sh" -x "$d/s.minisig" -P ${publicKey}`,
    `${shell(options, options.token)} "$d/s.sh"`,
  ].join(' && ')
}
