import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import { PLAYBOOK_PAGE_SIZE } from '@/shared/config/constants'
import type { ApiError } from '@/shared/lib/http/api-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { getGenerationStatus } from '../api/generate'
import { getPlaybook } from '../api/get-playbook'
import { getVersionScript } from '../api/get-script'
import { getTarget } from '../api/get-target'
import { getVersion } from '../api/get-version'
import { getIpRules } from '../api/ip-rules'
import { getPlaybooks } from '../api/list-playbooks'
import { getRuns } from '../api/list-runs'
import { getVersions } from '../api/list-versions'
import {
  getMachines,
  getMachineTimeline,
  getVulnerabilities,
  type Machine,
  type MachineVulnerabilities,
  type TimelineEntry,
} from '../api/machines'
import { getPlaybookStats, type PlaybookStats } from '../api/stats'
import { getTags } from '../api/tags'
import type {
  CompileTargetValue,
  GenerationStatus,
  IpRuleListResponse,
  PlaybookFilter,
  PlaybookPageResponse,
  PlaybookResponse,
  RunListResponse,
  ScriptResponse,
  TagListResponse,
  TargetResponse,
  VersionPageResponse,
  VersionResponse,
} from '../api/types'

export function playbooksQueryOptions(
  workspace: string | null,
  page: number,
  filter: PlaybookFilter = {},
) {
  return queryOptions<PlaybookPageResponse, ApiError>({
    queryKey: queryKeys.playbooks(workspace, page, filter.q, filter.tag),
    queryFn: () =>
      getPlaybooks({
        limit: PLAYBOOK_PAGE_SIZE,
        offset: (page - 1) * PLAYBOOK_PAGE_SIZE,
        workspace,
        ...filter,
      }),
    placeholderData: keepPreviousData,
  })
}

export function tagsQueryOptions(workspace: string | null) {
  return queryOptions<TagListResponse, ApiError>({
    queryKey: queryKeys.tags(workspace),
    queryFn: () => getTags(workspace),
  })
}

export function versionScriptQueryOptions(versionId: string) {
  return queryOptions<ScriptResponse, ApiError>({
    queryKey: queryKeys.versionScript(versionId),
    queryFn: () => getVersionScript(versionId),
    staleTime: Number.POSITIVE_INFINITY,
    retry: false,
  })
}

export function ipRulesQueryOptions(playbookId: string) {
  return queryOptions<IpRuleListResponse, ApiError>({
    queryKey: queryKeys.playbookIpRules(playbookId),
    queryFn: () => getIpRules(playbookId),
  })
}

export function playbookQueryOptions(id: string) {
  return queryOptions<PlaybookResponse, ApiError>({
    queryKey: queryKeys.playbook(id),
    queryFn: () => getPlaybook(id),
    staleTime: 0,
  })
}

export function versionsQueryOptions(id: string, page: number) {
  return queryOptions<VersionPageResponse, ApiError>({
    queryKey: queryKeys.playbookVersions(id, page),
    queryFn: () =>
      getVersions(id, { limit: PLAYBOOK_PAGE_SIZE, offset: (page - 1) * PLAYBOOK_PAGE_SIZE }),
    placeholderData: keepPreviousData,
  })
}

export function versionQueryOptions(id: string) {
  return queryOptions<VersionResponse, ApiError>({
    queryKey: queryKeys.version(id),
    queryFn: () => getVersion(id),
    staleTime: Number.POSITIVE_INFINITY,
  })
}

export function runsQueryOptions(playbookId: string) {
  return queryOptions<RunListResponse, ApiError>({
    queryKey: queryKeys.runs(playbookId),
    queryFn: () => getRuns(playbookId),
    refetchInterval: 30_000,
  })
}

export function statsQueryOptions(playbookId: string, days: number) {
  return queryOptions<PlaybookStats, ApiError>({
    queryKey: queryKeys.playbookStats(playbookId, days),
    queryFn: () => getPlaybookStats(playbookId, days),
    refetchInterval: 60_000,
  })
}

export function machinesQueryOptions(playbookId: string) {
  return queryOptions<{ items: Machine[] }, ApiError>({
    queryKey: queryKeys.machines(playbookId),
    queryFn: () => getMachines(playbookId),
    refetchInterval: 30_000,
  })
}

export function vulnerabilitiesQueryOptions(playbookId: string) {
  return queryOptions<{ items: MachineVulnerabilities[] }, ApiError>({
    queryKey: queryKeys.vulnerabilities(playbookId),
    queryFn: () => getVulnerabilities(playbookId),
    refetchInterval: 60_000,
  })
}

export function machineTimelineQueryOptions(playbookId: string, identity: string) {
  return queryOptions<{ items: TimelineEntry[] }, ApiError>({
    queryKey: queryKeys.machineTimeline(playbookId, identity),
    queryFn: () => getMachineTimeline(playbookId, identity),
  })
}

export function generationStatusQueryOptions(workspace: string | null | undefined) {
  return queryOptions<GenerationStatus, ApiError>({
    queryKey: queryKeys.generation(workspace ?? null),
    queryFn: () => getGenerationStatus(workspace ?? null),
    enabled: workspace !== undefined,
    staleTime: 60_000,
  })
}

export function targetQueryOptions(versionId: string, target: CompileTargetValue) {
  return queryOptions<TargetResponse, ApiError>({
    queryKey: queryKeys.target(versionId, target),
    queryFn: () => getTarget(versionId, target),
    staleTime: Number.POSITIVE_INFINITY,
    retry: false,
  })
}
