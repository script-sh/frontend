export type OsTargetValue = 'ubuntu' | 'debian' | 'alpine'
export type VisibilityValue = 'public' | 'private'

export type StepContextJson = {
  cwd?: string
  env?: Record<string, string>
  run_as?: string
  umask?: string
}

export type PackageStateValue = 'present' | 'absent' | 'latest' | 'purged'
export type PackagePayloadJson = {
  module: 'package'
  name: string
  state: PackageStateValue
  version?: string | null
}
export type DirectoryPayloadJson = {
  module: 'directory'
  path: string
  state: 'present' | 'absent'
  mode?: string
  owner?: string
}
export type CommandPayloadJson = { module: 'command'; argv: string[] }
export type RawShellPayloadJson = { module: 'raw_shell'; script: string }
export type FilePayloadJson = {
  module: 'file'
  path: string
  content: string
  state: 'present' | 'absent'
  mode: string
  owner?: string
}
export type LineInFilePayloadJson = {
  module: 'line_in_file'
  path: string
  line: string
  state: 'present' | 'absent'
}
export type ServicePayloadJson = {
  module: 'service'
  name: string
  state?: 'started' | 'stopped' | 'restarted' | 'reloaded' | null
  enabled?: boolean | null
}
export type UserPayloadJson = {
  module: 'user'
  name: string
  state: 'present' | 'absent'
  system: boolean
  shell?: string | null
  home?: string | null
  groups?: string[] | null
}
export type DownloadPayloadJson = {
  module: 'download'
  url: string
  path: string
  sha256: string
  mode: string
  owner?: string | null
}
export type SysctlPayloadJson = { module: 'sysctl'; key: string; value: string }
export type GroupPayloadJson = {
  module: 'group'
  name: string
  state: 'present' | 'absent'
  system: boolean
}
export type AssertPayloadJson = {
  module: 'assert'
  arch?: string[] | null
  commands?: string[] | null
  min_free_mb?: number | null
  path: string
  min_memory_mb?: number | null
}
export type CronPayloadJson = {
  module: 'cron'
  name: string
  schedule: string
  command: string
  user: string
  state: 'present' | 'absent'
}
export type TemplatePayloadJson = {
  module: 'template'
  path: string
  content: string
  mode: string
  owner?: string | null
}
export type StepPayloadJson =
  | PackagePayloadJson
  | DirectoryPayloadJson
  | CommandPayloadJson
  | RawShellPayloadJson
  | FilePayloadJson
  | LineInFilePayloadJson
  | ServicePayloadJson
  | UserPayloadJson
  | DownloadPayloadJson
  | SysctlPayloadJson
  | GroupPayloadJson
  | AssertPayloadJson
  | CronPayloadJson
  | TemplatePayloadJson

export type PullsResponse = { count: number; last_pulled_at: string | null }

export type StepResponse = {
  index: number
  hash_id: string
  payload: StepPayloadJson
  context: StepContextJson
}

export type VersionResponse = {
  id: string
  short_id?: string
  playbook_id: string
  version_number: number
  targets: string[]
  context: StepContextJson
  revoked_at: string | null
  restored_from_version_id: string | null
  created_at: string
  pullable: boolean
  pulls: PullsResponse
  required_variables: string[]
  steps: StepResponse[]
}

export type VersionSummaryResponse = {
  id: string
  short_id?: string
  version_number: number
  targets: string[]
  step_count: number
  revoked_at: string | null
  restored_from_version_id: string | null
  created_at: string
  pullable: boolean
  pulls: PullsResponse
}

export type PlaybookSummaryResponse = {
  id: string
  short_id?: string
  workspace_id: string
  title: string
  default_targets: string[]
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
  forked_from_version_id?: string | null
}

export type ForkRequest = { version_id: string; workspace_id?: string; title?: string }

export type PageResponse<T> = { items: T[]; total: number; limit: number; offset: number }
export type PlaybookPageResponse = PageResponse<PlaybookSummaryResponse>
export type VersionPageResponse = PageResponse<VersionSummaryResponse>

export type StepRequest = { payload: StepPayloadJson; context?: StepContextJson }
export type NewPlaybookRequest = {
  title: string
  targets: OsTargetValue[]
  steps: StepRequest[]
  workspace_id?: string
}
export type NewVersionRequest = { steps: StepRequest[]; targets: OsTargetValue[] }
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

export type SigningKeyResponse = {
  enabled: boolean
  key_id: string | null
  public_key: string | null
}

export type IpRuleMode = 'allow' | 'deny'
export type IpRule = { id: number; mode: IpRuleMode; cidr: string; created_at: string }
export type IpRuleListResponse = { items: IpRule[] }
export type IpRuleRequest = { mode: IpRuleMode; cidr: string }

export type PlaybookFilter = { q?: string | undefined; tag?: string | undefined }
export type ValidateRequest = {
  targets: OsTargetValue[]
  context?: StepContextJson
  steps: StepRequest[]
}
export type ValidateResponse = {
  ok: boolean
  findings: { field: string; code: string; message: string }[]
  script: string | null
  required_variables: string[]
}
export type GateFindingJson = { field: string; code: string; message: string }
export type GenerationStatus = {
  available: boolean
  daily_limit: number | null
  used: number | null
  source: 'workspace' | 'platform' | 'none'
  model: string | null
}
export type GenerateRequest = {
  description: string
  targets: OsTargetValue[]
  steps?: StepRequest[]
  history?: { role: 'user' | 'assistant'; content: string }[]
  workspace_id?: string
}
export type GenerateResponse = {
  ok: boolean
  title: string
  steps: { payload: StepPayloadJson; context: StepContextJson | null }[]
  notes: string[]
  findings: GateFindingJson[]
  required_variables: string[]
  attempts: number
  remaining: number | null
}
export type RunStatusValue = 'ok' | 'failed' | 'clean' | 'drift'
export type RunResponse = {
  id: number
  version_id: string
  version_number: number
  status: RunStatusValue
  step: number
  total: number
  exit_code: number
  seconds: number
  os: string | null
  client_ip: string | null
  reported_at: string
  drifted: number[]
  unchecked: number[]
}
export type RunListResponse = { items: RunResponse[] }

export type ExplanationResponse = {
  summary: string
  steps: { index: number; text: string }[]
  cautions: string[]
  cached: boolean
  remaining: number | null
}
export type CompileTargetValue = 'bash' | 'dockerfile' | 'cloud-init' | 'ansible'
export type TargetResponse = {
  target: CompileTargetValue
  ok: boolean
  content: string | null
  filename: string
  media_type: string
  findings: GateFindingJson[]
}
export type AnalysisStatusValue =
  | 'pending'
  | 'completed'
  | 'failed'
  | 'skipped'
  | 'none'
  | 'unavailable'
export type SeverityValue = 'info' | 'low' | 'medium' | 'high' | 'critical'
export type AnalysisResponse = {
  status: AnalysisStatusValue
  verdict: SeverityValue | null
  risk_score: number | null
  summary: string | null
  findings: {
    step_index: number | null
    severity: SeverityValue
    category: string
    message: string
  }[]
  analyzer: string | null
}
