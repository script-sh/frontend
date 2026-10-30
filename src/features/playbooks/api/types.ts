export type OsTargetValue = 'ubuntu' | 'debian' | 'alpine'
export type VisibilityValue = 'public' | 'private'

export type StepContextJson = {
  cwd?: string
  env?: Record<string, string>
  run_as?: string
  umask?: string
}

export type PackagePayloadJson = { module: 'package'; name: string; state: 'present' | 'absent' }
export type DirectoryPayloadJson = {
  module: 'directory'
  path: string
  state: 'present' | 'absent'
  mode?: string
  owner?: string
}
export type CommandPayloadJson = { module: 'command'; argv: string[] }
export type RawShellPayloadJson = { module: 'raw_shell'; script: string }
export type StepPayloadJson =
  | PackagePayloadJson
  | DirectoryPayloadJson
  | CommandPayloadJson
  | RawShellPayloadJson

export type PullsResponse = { count: number; last_pulled_at: string | null }

export type StepResponse = {
  index: number
  hash_id: string
  payload: StepPayloadJson
  context: StepContextJson
}

export type VersionResponse = {
  id: string
  playbook_id: string
  version_number: number
  os_target: string
  context: StepContextJson
  revoked_at: string | null
  created_at: string
  pullable: boolean
  pulls: PullsResponse
  steps: StepResponse[]
}

export type VersionSummaryResponse = {
  id: string
  version_number: number
  os_target: string
  step_count: number
  revoked_at: string | null
  created_at: string
  pullable: boolean
  pulls: PullsResponse
}

export type PlaybookSummaryResponse = {
  id: string
  title: string
  default_os_target: string
  visibility: VisibilityValue
  latest_link_enabled: boolean
  tags: string[]
  pulls: PullsResponse
  current_version: VersionSummaryResponse
  created_at: string
  updated_at: string
}

export type PlaybookResponse = Omit<PlaybookSummaryResponse, 'current_version'> & {
  default_context: StepContextJson
  current_version: VersionResponse
}

export type PageResponse<T> = { items: T[]; total: number; limit: number; offset: number }
export type PlaybookPageResponse = PageResponse<PlaybookSummaryResponse>
export type VersionPageResponse = PageResponse<VersionSummaryResponse>

export type StepRequest = { payload: StepPayloadJson; context?: StepContextJson }
export type NewPlaybookRequest = { title: string; os_target: OsTargetValue; steps: StepRequest[] }
export type NewVersionRequest = { steps: StepRequest[]; os_target: OsTargetValue }
export type RenamePlaybookRequest = { title: string }
export type DeletePlaybookRequest = { confirm_title: string }
export type AccessRequest = { visibility?: VisibilityValue; latest_link_enabled?: boolean }
export type TagsRequest = { tags: string[] }
export type TagCount = { tag: string; count: number }
export type TagListResponse = { items: TagCount[] }

export type ScriptResponse = {
  script: string
  content_hash: string
  byte_size: number
  compiler_version: number
  gate_version: string
  created_at: string
}

export type IpRuleMode = 'allow' | 'deny'
export type IpRule = { id: number; mode: IpRuleMode; cidr: string; created_at: string }
export type IpRuleListResponse = { items: IpRule[] }
export type IpRuleRequest = { mode: IpRuleMode; cidr: string }

export type PlaybookFilter = { q?: string | undefined; tag?: string | undefined }
