import type { OnboardingIntent } from '@/features/session'

export function welcomeDue(
  intent: OnboardingIntent | null | undefined,
  hasSharedWorkspace: boolean,
): boolean {
  return intent === null && !hasSharedWorkspace
}

export function intentChoices(consoleAvailable: boolean): readonly OnboardingIntent[] {
  return consoleAvailable ? ['solo', 'team', 'company'] : ['solo', 'team']
}
