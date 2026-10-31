'use client'

import { useTranslations } from 'next-intl'
import { targetsLabel } from '../model/os-target'

export function useTargetsLabel(): (targets: readonly string[]) => string {
  const t = useTranslations('playbooks')
  return (targets) => targetsLabel(targets, t('anyLinux'))
}
