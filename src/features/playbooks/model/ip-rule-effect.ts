import type { IpRule, VisibilityValue } from '../api/types'

export type RuleEffect = 'blocks' | 'opens' | 'inactive'

export function ruleEffect(rule: Pick<IpRule, 'mode'>, visibility: VisibilityValue): RuleEffect {
  if (rule.mode === 'deny') return 'blocks'
  return visibility === 'private' ? 'opens' : 'inactive'
}

export function refusedToEveryone(
  rules: readonly Pick<IpRule, 'mode'>[],
  visibility: VisibilityValue,
): boolean {
  return visibility === 'private' && !rules.some((rule) => rule.mode === 'allow')
}
