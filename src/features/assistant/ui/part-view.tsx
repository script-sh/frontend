'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { ChangeRequestCard } from '@/features/change-requests'
import { asTargets, targetsLabel } from '@/features/playbooks'
import { useCurrentWorkspace, useSwitchWorkspace } from '@/features/workspaces'
import { routes } from '@/shared/config/routes'
import { useRouter } from '@/shared/i18n/navigation'
import { translateKey } from '@/shared/i18n/translate-key'
import { requestSpotlight } from '@/shared/lib/spotlight/spotlight'
import { Button } from '@/shared/ui/button'
import { IconArrowRight } from '@/shared/ui/icon'
import { Link } from '@/shared/ui/link'
import { Markdown } from '@/shared/ui/markdown'
import { interimOf } from '../model/cards'
import { isModel } from '../model/chat-choice'
import type { HeldPart } from '../model/chat-parts'
import { focusOf, isDestination, resolveDestination } from '../model/destinations'
import { knownAgent, toolInputText } from '../model/labels'
import { errorCopyKeyFor, pauseCopyKey } from '../model/pause-copy'
import { useAssistantState } from '../model/use-assistant'
import { useCardRenderer } from './card-renderer'
import { ChartView, TableView } from './displays'
import { useModelName } from './model-picker'
import { useToolText } from './use-tool-text'

const MUTED = 'm-0 text-body-small text-fg-muted'

export type PartViewProps = {
  part: HeldPart
  workspaceId: string
  manager: boolean
  compact?: boolean
}

export function PauseNotice({
  reason,
  workspaceId,
  manager,
}: {
  reason: string
  workspaceId: string
  manager: boolean
}): ReactNode {
  const t = useTranslations('assistant')
  const root = useTranslations()
  const assistant = useAssistantState(workspaceId)
  const { key, action } = pauseCopyKey(reason)
  const operatorId = assistant.data?.operator_id ?? null
  const target =
    action === 'ai'
      ? routes.workspace(workspaceId, { tab: 'ai' })
      : action === 'operators'
        ? routes.workspace(workspaceId, { tab: 'operators' })
        : action === 'operator' && operatorId !== null
          ? routes.operator(workspaceId, operatorId)
          : null
  return (
    <div className="flex flex-col gap-1 rounded-large border border-[var(--borderColor-attention-muted)] bg-attention-muted px-4 py-3 text-body-medium">
      <span>{translateKey(root, key, { code: reason })}</span>
      {manager && action !== null && target !== null ? (
        <Link href={target}>{t(`pauseAction.${action}`)}</Link>
      ) : null}
    </div>
  )
}

function NavigateButton({
  part,
  workspaceId,
}: {
  part: Extract<HeldPart, { kind: 'navigate' }>
  workspaceId: string
}): ReactNode {
  const t = useTranslations('assistant.parts')
  const router = useRouter()
  const { current, workspaces } = useCurrentWorkspace()
  const switchWorkspace = useSwitchWorkspace()
  const href = resolveDestination(part, workspaceId)
  if (href === null) {
    return (
      <p className={MUTED}>
        {part.label} · {t('cannotOpen')}
      </p>
    )
  }
  return (
    <div>
      <Button
        size="small"
        leadingIcon={<IconArrowRight />}
        onClick={() => {
          const member = workspaces?.some((workspace) => workspace.id === workspaceId) === true
          if (member && current?.id !== workspaceId) switchWorkspace(workspaceId)
          router.push(href)
          const focus = focusOf(part)
          if (focus !== null) requestSpotlight(focus, href)
        }}
        className="max-w-full"
        title={part.label}
      >
        <span className="block max-w-[16rem] truncate">{part.label}</span>
      </Button>
    </div>
  )
}

function CardView({
  part,
  workspaceId,
  compact,
}: {
  part: Extract<HeldPart, { kind: 'card' }>
  workspaceId: string
  compact: boolean
}): ReactNode {
  const t = useTranslations('assistant.cards')
  const renderCard = useCardRenderer()
  if (part.value.card === 'change_request') {
    return <ChangeRequestCard id={part.value.changeRequestId} compact={compact} />
  }
  const rendered = renderCard === null ? null : renderCard(part.value, { workspaceId, compact })
  if (rendered !== null && rendered !== undefined) return rendered
  const interim = interimOf(part.value)
  if (interim.kind === 'text') {
    return (
      <p className={MUTED}>{t(interim.key as 'machinesCount', { count: interim.count ?? 0 })}</p>
    )
  }
  if (interim.kind === 'selector') {
    return (
      <div className="flex flex-wrap items-center gap-2 text-body-small">
        <code className="rounded-medium bg-neutral-muted px-1.5 py-0.5 font-mono">
          {interim.selector}
        </code>
        <Link href={interim.href}>{t(interim.key as 'seeOnFleet')}</Link>
      </div>
    )
  }
  return (
    <div className="text-body-small">
      <Link href={interim.href}>{t(interim.key as 'openPlaybook')}</Link>
    </div>
  )
}

function ToolLine({ part }: { part: Extract<HeldPart, { kind: 'tool' }> }): ReactNode {
  const local = useTranslations('assistant.local')
  const text = useToolText()(part)
  return (
    <details
      className={
        text.refused ? 'text-body-small text-fg-attention' : 'text-body-small text-fg-muted'
      }
    >
      <summary className="cursor-pointer">
        {text.label}
        {text.outcome === null ? '' : ` · ${text.outcome}`}
      </summary>
      <div className="mt-1 flex flex-col gap-1 text-fg-muted">
        {text.steered ? <p className="m-0 text-fg-attention">{local('steered')}</p> : null}
        <span className="font-mono">{part.capability}</span>
        <pre className="m-0 overflow-x-auto whitespace-pre-wrap break-words rounded-medium bg-neutral-muted p-2 font-mono">
          {toolInputText(part.input)}
        </pre>
        <span>{part.outcome}</span>
      </div>
    </details>
  )
}

function Handoff({ part }: { part: Extract<HeldPart, { kind: 'handoff' }> }): ReactNode {
  const t = useTranslations('assistant')
  const agents = useTranslations('assistant.agents')
  const name = knownAgent(part.to) ? translateKey(agents, part.to) : part.to
  return (
    <details className="text-body-small text-fg-muted">
      <summary className="cursor-pointer">{t('parts.answering', { agent: name })}</summary>
      <p className="m-0 mt-1 whitespace-pre-wrap break-words">{part.task}</p>
    </details>
  )
}

function ChoiceLine({
  part,
  workspaceId,
}: {
  part: Extract<HeldPart, { kind: 'text' }>
  workspaceId: string
}): ReactNode {
  const t = useTranslations('assistant.models')
  const nameOf = useModelName()
  const status = useAssistantState(workspaceId).data
  const { model, effort } = part
  if (model === null && effort === null) return null
  const entry = model === null ? undefined : status?.models?.find((item) => isModel(item, model))
  const name =
    model === null
      ? null
      : entry !== undefined
        ? nameOf(entry)
        : 'platform' in model
          ? t('platform')
          : model.id
  const line = [
    name === null ? null : t('current', { model: name }),
    effort === null ? null : t('effort', { effort: t(`efforts.${effort}`) }),
  ].filter((item) => item !== null)
  return <span className="text-body-small text-fg-subtle">{line.join(' · ')}</span>
}

function PersonText({
  part,
  workspaceId,
}: {
  part: Extract<HeldPart, { kind: 'text' }>
  workspaceId: string
}): ReactNode {
  const t = useTranslations('assistant')
  const destinations = useTranslations('assistant.destinations')
  const playbooks = useTranslations('playbooks')
  const destination = part.context?.destination
  return (
    <div className="flex flex-col items-end gap-1">
      <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-large bg-selected px-4 py-2.5 text-body-medium">
        {part.text}
      </div>
      {part.mode === 'normal' ? null : (
        <span className="text-body-small text-fg-subtle">
          {t('modes.currentMode', { mode: t(`modes.${part.mode}`) })}
          {part.targets === null
            ? null
            : ` · ${targetsLabel(asTargets(part.targets), playbooks('anyLinux'))}`}
        </span>
      )}
      <ChoiceLine part={part} workspaceId={workspaceId} />
      {destination !== undefined && isDestination(destination) ? (
        <span className="text-body-small text-fg-subtle">
          {t('parts.onDestination', { destination: translateKey(destinations, destination) })}
        </span>
      ) : null}
    </div>
  )
}

export function PartView({
  part,
  workspaceId,
  manager,
  compact = false,
}: PartViewProps): ReactNode {
  const t = useTranslations('assistant')
  const root = useTranslations()
  switch (part.kind) {
    case 'text':
      return part.role === 'person' ? (
        <PersonText part={part} workspaceId={workspaceId} />
      ) : (
        <Markdown text={part.text} />
      )
    case 'handoff':
      return <Handoff part={part} />
    case 'tool':
      return <ToolLine part={part} />
    case 'card':
      return <CardView part={part} workspaceId={workspaceId} compact={compact} />
    case 'navigate':
      return <NavigateButton part={part} workspaceId={workspaceId} />
    case 'chart':
      return <ChartView chart={part.chart} />
    case 'table':
      return <TableView table={part.table} />
    case 'suggestions':
      return null
    case 'paused':
      return <PauseNotice reason={part.reason} workspaceId={workspaceId} manager={manager} />
    case 'stopped':
      return <p className={MUTED}>{t('parts.stopped')}</p>
    case 'error':
      return (
        <p className={MUTED}>
          {translateKey(root, errorCopyKeyFor(part.code), { code: part.code })}
        </p>
      )
    case 'done':
      return null
    case 'unknown':
      return <p className={MUTED}>{t('parts.cannotShow')}</p>
  }
}
