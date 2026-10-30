import { env } from '@/shared/config/env'

export type PullTarget =
  | { kind: 'pinned'; versionId: string }
  | { kind: 'latest'; playbookId: string }

export function pullUrl(target: PullTarget): string {
  const id = target.kind === 'pinned' ? target.versionId : target.playbookId
  return `${env.pullBase}/${encodeURIComponent(id)}`
}

export function pullCommand(target: PullTarget): string {
  return `curl -fsSL ${pullUrl(target)} | bash`
}

export function pullCommandWithToken(target: PullTarget): string {
  return `curl -fsSL -H "Authorization: Bearer $SCRIPTSH_TOKEN" ${pullUrl(target)} | bash`
}
