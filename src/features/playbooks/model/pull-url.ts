import { env } from '@/shared/config/env'

export type PullTarget =
  | { kind: 'pinned'; versionId: string }
  | { kind: 'latest'; playbookId: string }

export type CommandOptions = { report: boolean }

export function pullUrl(target: PullTarget): string {
  const id = target.kind === 'pinned' ? target.versionId : target.playbookId
  return `${env.pullBase}/${encodeURIComponent(id)}`
}

function shell(options: CommandOptions, forwardToken: boolean): string {
  if (!options.report) return 'bash'
  const token = forwardToken ? ' SCRIPTSH_TOKEN="$SCRIPTSH_TOKEN"' : ''
  return `SCRIPTSH_REPORT=${env.apiUrl}${token} bash`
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
  return `curl -fsSL -H "Authorization: Bearer $SCRIPTSH_TOKEN" ${pullUrl(target)} | ${shell(options, true)}`
}
