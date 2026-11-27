import { env } from '@/shared/config/env'

export type PullTarget =
  | { kind: 'pinned'; versionId: string; shortId?: string | undefined }
  | { kind: 'latest'; playbookId: string; shortId?: string | undefined }

export type RunFlags = { check: boolean; sudo: boolean }

export type CurlAccess = {
  visibility: 'public' | 'private'
  latestLinkEnabled: boolean
}

const ROOT_MODULES: ReadonlySet<string> = new Set(['package', 'service', 'user', 'group', 'sysctl'])

export function needsRoot(modules: readonly string[]): boolean {
  return modules.some((module) => ROOT_MODULES.has(module))
}

function uuidOf(target: PullTarget): string {
  return target.kind === 'pinned' ? target.versionId : target.playbookId
}

export function runId(target: PullTarget): string {
  return target.shortId ?? uuidOf(target)
}

export function runCommand(target: PullTarget, flags: RunFlags): string {
  const check = flags.check ? ' --check' : ''
  const sudo = flags.sudo ? ' --sudo' : ''
  return `scriptsh run ${runId(target)}${check}${sudo}`
}

export function curlServes(target: PullTarget, access: CurlAccess): boolean {
  if (access.visibility !== 'public') return false
  return target.kind === 'pinned' || access.latestLinkEnabled
}

function curlUrl(target: PullTarget): string {
  if (target.shortId !== undefined) return `${env.apiUrl}/r/${encodeURIComponent(target.shortId)}`
  return `${env.pullBase}/${encodeURIComponent(uuidOf(target))}`
}

function curlShell(options: CurlOptions): string {
  if (!options.sudo) return 'bash'
  if (options.variables.length === 0) return 'sudo bash'
  return `sudo --preserve-env=${options.variables.join(',')} bash`
}

export type CurlOptions = { sudo: boolean; variables: readonly string[] }

export function curlCommand(
  target: PullTarget,
  access: CurlAccess,
  options: CurlOptions,
): string | null {
  if (!curlServes(target, access)) return null
  return `curl -fsSL ${curlUrl(target)} | ${curlShell(options)}`
}
