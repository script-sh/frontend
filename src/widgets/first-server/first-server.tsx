'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { offerComposerDraft } from '@/features/assistant'
import { LabelChips, type MachineSummary, useMachine, useWorkspaceMachines } from '@/features/fleet'
import {
  arrivedMachine,
  firstAction,
  installCommand,
  isInstallScript,
  manualCommand,
  skipConnect,
  TOKEN_HOURS,
  TOKEN_SERVERS,
} from '@/features/onboarding'
import { getSigningKey } from '@/features/playbooks'
import { useSession } from '@/features/session'
import {
  allows,
  useCurrentWorkspace,
  useOnboardingToken,
  useSwitchWorkspace,
  type Workspace,
} from '@/features/workspaces'
import { originPaths } from '@/shared/config/api-paths'
import { env } from '@/shared/config/env'
import { routes } from '@/shared/config/routes'
import { useRouter } from '@/shared/i18n/navigation'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { apiText } from '@/shared/lib/http/client'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { Button } from '@/shared/ui/button'
import { Flash } from '@/shared/ui/flash'
import { IconCheck, IconCircleCheck, IconCopy, IconShieldCheck } from '@/shared/ui/icon'
import { Link } from '@/shared/ui/link'
import { Panel } from '@/shared/ui/panel'
import { Skeleton } from '@/shared/ui/skeleton'
import { Spinner } from '@/shared/ui/spinner'

export const ARRIVAL_POLL_MS = 3_000

async function installerOffered(): Promise<boolean> {
  try {
    return isInstallScript(await apiText({ path: originPaths.installScript, from: 'origin' }))
  } catch {
    return false
  }
}

function inlineCode(chunks: ReactNode): ReactNode {
  return (
    <code className="rounded-small bg-neutral-muted px-1 py-px font-mono text-[12px]">
      {chunks}
    </code>
  )
}

function CommandBlock({ text }: { text: string }): ReactNode {
  const t = useTranslations('onboarding.connect.command')
  const [copied, setCopied] = useState(false)
  const copy = (): void => {
    const clipboard: Clipboard | undefined = navigator.clipboard
    if (clipboard === undefined) return
    void clipboard.writeText(text).then(
      () => setCopied(true),
      () => setCopied(false),
    )
  }
  return (
    <div
      className="flex items-start gap-3 rounded-medium border py-2 pr-2 pl-3 font-mono text-[13px]"
      style={{
        backgroundColor: 'var(--terminal-bgColor)',
        borderColor: 'var(--terminal-borderColor)',
        color: 'var(--terminal-fgColor)',
      }}
    >
      <code className="min-w-0 flex-1 whitespace-pre-wrap break-all py-1">{text}</code>
      <Button size="small" onClick={copy} leadingIcon={copied ? <IconCheck /> : <IconCopy />}>
        {copied ? t('copied') : t('copy')}
      </Button>
    </div>
  )
}

function AgentFacts(): ReactNode {
  const t = useTranslations('onboarding.connect')
  return (
    <div className="grid grid-cols-2 gap-4">
      <div className="flex flex-col gap-2 rounded-large border border-border-default bg-default px-4 py-3">
        <span className="text-body-medium text-weight-semibold">{t('can.title')}</span>
        <ul className="m-0 flex list-disc flex-col gap-1 pl-5 text-body-small text-fg-muted">
          <li>{t('can.facts')}</li>
          <li>{t('can.signed')}</li>
        </ul>
      </div>
      <div className="flex flex-col gap-2 rounded-large border border-border-default bg-default px-4 py-3">
        <span className="flex items-center gap-2 text-body-medium text-weight-semibold">
          <IconShieldCheck size={16} />
          {t('cannot.title')}
        </span>
        <ul className="m-0 flex list-disc flex-col gap-1 pl-5 text-body-small text-fg-muted">
          <li>{t('cannot.ssh')}</li>
          <li>{t('cannot.port')}</li>
        </ul>
      </div>
    </div>
  )
}

function InstallSteps({ secret }: { secret: string }): ReactNode {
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
      <span className="text-body-small text-fg-muted">{t('manual.why')}</span>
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

function SuggestedAction({ machine }: { machine: MachineSummary }): ReactNode {
  const t = useTranslations('onboarding.connect.action')
  const router = useRouter()
  const detail = useMachine(machine.id, (data) =>
    data === undefined || data.facts === null ? ARRIVAL_POLL_MS : false,
  )
  const action = firstAction(detail.data?.facts ?? null)
  if (action === null) return null
  const name = machine.name
  return (
    <div className="flex flex-col gap-2 rounded-large border border-border-default bg-default px-4 py-3">
      <span className="text-body-medium text-weight-semibold">{t('title')}</span>
      <span className="text-body-small text-fg-muted">{t(`${action}.body`, { name })}</span>
      <div className="flex items-center gap-3">
        <Button
          variant="primary"
          size="small"
          onClick={() => {
            offerComposerDraft(t(`${action}.prompt`, { name }))
            router.push(routes.home())
          }}
        >
          {t('open')}
        </Button>
        <span className="text-body-small text-fg-muted">{t('hint')}</span>
      </div>
    </div>
  )
}

function Arrived({ machine }: { machine: MachineSummary }): ReactNode {
  const t = useTranslations('onboarding.connect.arrived')
  return (
    <div className="flex flex-col gap-4">
      <div
        aria-live="polite"
        className="flex flex-col gap-2 rounded-large border border-[var(--borderColor-success-muted)] bg-success-muted px-4 py-3"
      >
        <span className="flex items-center gap-2 text-body-medium text-weight-semibold">
          <span className="text-fg-success">
            <IconCircleCheck size={16} />
          </span>
          {t('title', { name: machine.name })}
        </span>
        <span className="text-body-small text-fg-muted">
          {[machine.os, machine.arch].filter(Boolean).join(' · ') || t('noOs')}
        </span>
        <LabelChips labels={machine.labels} />
        <div className="mt-1 flex items-center gap-2">
          <Link href={routes.fleetMachine(machine.id)} variant="plain" tabIndex={-1}>
            <Button variant="primary" size="small">
              {t('machine')}
            </Button>
          </Link>
          <Link href={routes.home()} variant="plain" tabIndex={-1}>
            <Button size="small">{t('assistant')}</Button>
          </Link>
        </div>
      </div>
      <SuggestedAction machine={machine} />
    </div>
  )
}

function Waiting({ workspaceId, tokenId }: { workspaceId: string; tokenId: number }): ReactNode {
  const t = useTranslations('onboarding.connect')
  const [found, setFound] = useState(false)
  const machines = useWorkspaceMachines(workspaceId, found ? false : ARRIVAL_POLL_MS)
  const machine = arrivedMachine(machines.data?.items, tokenId)

  useEffect(() => {
    if (machine !== null) setFound(true)
  }, [machine])

  if (machine !== null) return <Arrived machine={machine} />
  return (
    <div
      role="status"
      className="flex items-center gap-3 rounded-large border border-border-default border-dashed px-4 py-3"
    >
      <Spinner />
      <div className="flex flex-col gap-0.5">
        <span className="text-body-medium text-weight-medium">{t('waiting')}</span>
        <span className="text-body-small text-fg-muted">{t('waitingHint')}</span>
      </div>
    </div>
  )
}

function Connect({ workspace }: { workspace: Workspace }): ReactNode {
  const t = useTranslations('onboarding.connect')
  const root = useTranslations()
  const mint = useOnboardingToken()
  const { mutate } = mint
  const requested = useRef(false)

  useEffect(() => {
    if (requested.current) return
    requested.current = true
    mutate(workspace.id)
  }, [mutate, workspace.id])

  if (mint.error !== null) {
    return (
      <Flash tone="danger">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span>
            {t('command.mintFailed')} {translateKey(root, errorCopyKey(mint.error, 'generic'))}
          </span>
          <Button size="small" onClick={() => mutate(workspace.id)}>
            {t('command.retry')}
          </Button>
        </div>
      </Flash>
    )
  }

  const token = mint.data
  if (token === undefined) return <Skeleton height={120} radius="medium" />

  return (
    <div className="flex flex-col gap-4">
      <InstallSteps secret={token.token} />
      <p className="m-0 text-body-small text-fg-muted">
        {t('command.token', { hours: TOKEN_HOURS, servers: TOKEN_SERVERS })}
      </p>
      <p className="m-0 text-body-small text-fg-muted">
        {t.rich('command.connected', { code: inlineCode })}
      </p>
      <Waiting workspaceId={workspace.id} tokenId={token.id} />
    </div>
  )
}

function WorkspaceGate(): ReactNode {
  const t = useTranslations('onboarding.connect')
  const { current, workspaces } = useCurrentWorkspace()
  const switchWorkspace = useSwitchWorkspace()
  const switcher = useTranslations('workspaces')

  if (current === undefined) return <Skeleton height={160} radius="medium" />

  if (allows(current.role, 'manage')) {
    return (
      <div className="flex flex-col gap-4">
        <p className="m-0 text-body-small text-fg-muted">
          {t('workspace', {
            name: current.kind === 'personal' ? switcher('personal') : current.name,
          })}
        </p>
        <Connect key={current.id} workspace={current} />
      </div>
    )
  }

  const personal = workspaces?.find((workspace) => workspace.kind === 'personal')
  return (
    <Flash tone="info" title={t('noManage.title', { name: current.name })}>
      <div className="flex flex-col gap-3">
        <span>{personal === undefined ? t('noManage.nobody') : t('noManage.body')}</span>
        {personal === undefined ? null : (
          <Button size="small" className="w-fit" onClick={() => switchWorkspace(personal.id)}>
            {t('noManage.switch')}
          </Button>
        )}
      </div>
    </Flash>
  )
}

export function FirstServer(): ReactNode {
  const t = useTranslations('onboarding.connect')
  const session = useSession()
  const router = useRouter()
  const userId = session.status === 'authenticated' ? (session.user?.id ?? null) : null

  const skip = (): void => {
    if (userId !== null) skipConnect(userId)
    router.push(routes.home())
  }

  return (
    <div className="mx-auto flex w-full max-w-[var(--container-md)] flex-col gap-6 px-4 py-8 md:px-10 md:py-12">
      <header className="flex items-start justify-between gap-6">
        <div className="flex flex-col gap-1.5">
          <h1 className="m-0 text-title-page">{t('title')}</h1>
          <p className="m-0 max-w-2xl text-body-medium text-fg-muted">{t('lead')}</p>
        </div>
        <Button variant="invisible" onClick={skip}>
          {t('skip')}
        </Button>
      </header>
      <AgentFacts />
      <Panel as="div" className="flex flex-col gap-4 p-5">
        <WorkspaceGate />
      </Panel>
    </div>
  )
}
