'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { getSigningKey } from '@/features/playbooks'
import { originPaths } from '@/shared/config/api-paths'
import { env } from '@/shared/config/env'
import { apiText } from '@/shared/lib/http/client'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { CopyBlock } from '@/shared/ui/copy-block'
import { Flash } from '@/shared/ui/flash'
import { Skeleton } from '@/shared/ui/skeleton'
import { installCommand, isInstallScript, manualCommand } from '../model/first-server'

async function installerOffered(): Promise<boolean> {
  try {
    return isInstallScript(await apiText({ path: originPaths.installScript, from: 'origin' }))
  } catch {
    return false
  }
}

export function inlineCode(chunks: ReactNode): ReactNode {
  return (
    <code className="rounded-small bg-neutral-muted px-1 py-px font-mono text-[12px]">
      {chunks}
    </code>
  )
}

function CommandBlock({ text }: { text: string }): ReactNode {
  const copy = useTranslations('common.copy')
  return <CopyBlock value={text} label={copy('command')} />
}

export function InstallSteps({ secret }: { secret: string }): ReactNode {
  const t = useTranslations('onboarding.connect')
  const installer = useQuery({
    queryKey: queryKeys.installScript,
    queryFn: installerOffered,
    staleTime: 5 * 60_000,
    retry: false,
  })
  const signing = useQuery({
    queryKey: queryKeys.signingKey,
    queryFn: getSigningKey,
    staleTime: 5 * 60_000,
    enabled: installer.data === false,
  })

  if (installer.data === undefined) return <Skeleton height={64} radius="medium" />

  if (installer.data) {
    return (
      <div className="flex flex-col gap-2">
        <span className="text-body-medium text-weight-semibold">{t('command.title')}</span>
        <span className="text-body-small text-fg-muted">{t('command.oneLiner')}</span>
        <CommandBlock text={installCommand(env.apiUrl, secret)} />
      </div>
    )
  }

  const keyId = signing.data?.enabled === true ? signing.data.key_id : null
  return (
    <div className="flex flex-col gap-2">
      <span className="text-body-medium text-weight-semibold">{t('manual.title')}</span>
      {signing.data === undefined ? (
        signing.isError ? (
          <Flash tone="danger">{t('manual.keyFailed')}</Flash>
        ) : (
          <Skeleton height={64} radius="medium" />
        )
      ) : keyId === null ? (
        <Flash tone="warning">{t('manual.unsigned')}</Flash>
      ) : (
        <ol className="m-0 flex list-decimal flex-col gap-2 pl-5 text-body-small">
          <li>{t.rich('manual.binary', { code: inlineCode })}</li>
          <li>
            <div className="flex flex-col gap-2">
              {t('manual.install')}
              <CommandBlock text={manualCommand(env.apiUrl, keyId, secret)} />
            </div>
          </li>
        </ol>
      )}
    </div>
  )
}
