import { apiPaths } from '@/shared/config/api-paths'
import { apiJson, apiVoid } from '@/shared/lib/http/client'
import type { IpRule, IpRuleListResponse, IpRuleRequest } from './types'

export function getIpRules(playbookId: string): Promise<IpRuleListResponse> {
  return apiJson<IpRuleListResponse>({
    path: apiPaths.playbookIpRules(playbookId),
    auth: 'required',
  })
}

export function postIpRule(playbookId: string, body: IpRuleRequest): Promise<IpRule> {
  return apiJson<IpRule>({
    path: apiPaths.playbookIpRules(playbookId),
    method: 'POST',
    body,
    auth: 'required',
  })
}

export function deleteIpRule(playbookId: string, ruleId: number): Promise<void> {
  return apiVoid({
    path: apiPaths.playbookIpRule(playbookId, ruleId),
    method: 'DELETE',
    auth: 'required',
  })
}
