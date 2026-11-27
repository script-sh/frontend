'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { translateKey } from '@/shared/i18n/translate-key'
import { cn } from '@/shared/lib/cn'
import {
  IconAlert,
  IconChart,
  IconCheck,
  IconChevronRight,
  IconFileCode,
  IconInbox,
  IconServer,
  IconSparkles,
  IconTerminal,
  IconZap,
} from '@/shared/ui/icon'
import { capabilityFamily, knownAgent, type StepFamily, toolInputText } from '../model/labels'
import type { StepPart } from '../model/timeline'
import { useToolText } from './use-tool-text'

const FAMILY_ICONS: Record<StepFamily, () => ReactNode> = {
  playbooks: () => <IconFileCode />,
  machines: () => <IconServer />,
  jobs: () => <IconTerminal />,
  requests: () => <IconInbox />,
  insights: () => <IconChart />,
  other: () => <IconZap />,
}

type Status = 'running' | 'done' | 'refused'

function statusOf(step: StepPart, running: boolean): Status {
  if (step.kind === 'tool' && (step.outcome === 'refused' || step.local)) return 'refused'
  return running ? 'running' : 'done'
}

function StatusMark({ status }: { status: Status }): ReactNode {
  const t = useTranslations('assistant.steps')
  if (status === 'running') {
    return <span role="img" aria-label={t('running')} className="step-dot-running shrink-0" />
  }
  if (status === 'refused') {
    return (
      <span className="step-check-in shrink-0 text-fg-attention">
        <IconAlert />
      </span>
    )
  }
  return (
    <span className="step-check-in shrink-0 text-fg-success">
      <IconCheck />
    </span>
  )
}

function StepRow({
  step,
  status,
  last,
}: {
  step: StepPart
  status: Status
  last: boolean
}): ReactNode {
  const t = useTranslations('assistant.parts')
  const agents = useTranslations('assistant.agents')
  const steps = useTranslations('assistant.local')
  const toolText = useToolText()
  const agentName = (name: string): string => (knownAgent(name) ? translateKey(agents, name) : name)
  const refused = status === 'refused'
  const family = step.kind === 'tool' ? capabilityFamily(step.capability) : 'other'
  const icon = step.kind === 'handoff' ? <IconSparkles /> : FAMILY_ICONS[family]()
  const specialist = step.kind === 'handoff' ? agentName(step.to) : agentName(step.agent ?? '')
  const tool = step.kind === 'tool' ? toolText(step) : null
  const description =
    step.kind === 'handoff' ? t('answering', { agent: agentName(step.to) }) : (tool?.label ?? '')

  return (
    <li className="step-arrive relative flex gap-3 pb-3 last:pb-0">
      {last ? null : (
        <span
          aria-hidden="true"
          className="absolute top-6 bottom-0 left-3 w-px -translate-x-1/2 bg-border-default"
        />
      )}
      <span
        className={cn(
          'relative z-10 flex size-6 shrink-0 items-center justify-center rounded-full border',
          refused
            ? 'border-[var(--borderColor-attention-muted)] bg-attention-muted text-fg-attention'
            : 'border-border-default bg-muted text-fg-muted',
        )}
      >
        {icon}
      </span>
      <details className="min-w-0 flex-1 text-body-small">
        <summary className="flex min-h-6 cursor-pointer list-none items-center gap-2 [&::-webkit-details-marker]:hidden">
          <span className="min-w-0 flex-1 truncate">
            {step.kind === 'tool' && specialist !== '' ? (
              <span className="text-fg-subtle">{specialist} · </span>
            ) : null}
            <span
              className={cn(
                refused ? 'text-fg-attention' : 'text-fg-muted',
                status === 'running' ? 'step-label-running' : null,
              )}
            >
              {description}
              {tool === null || tool.outcome === null ? '' : ` · ${tool.outcome}`}
            </span>
          </span>
          <StatusMark status={status} />
        </summary>
        {step.kind === 'handoff' ? (
          <p className="m-0 mt-1 whitespace-pre-wrap break-words text-fg-muted">{step.task}</p>
        ) : (
          <div className="mt-1 flex flex-col gap-1 text-fg-muted">
            {tool?.steered === true ? (
              <p className="m-0 text-fg-attention">{steps('steered')}</p>
            ) : null}
            <span className="font-mono">{step.capability}</span>
            <pre className="m-0 overflow-x-auto whitespace-pre-wrap break-words rounded-medium bg-neutral-muted p-2 font-mono">
              {toolInputText(step.input)}
            </pre>
          </div>
        )}
      </details>
    </li>
  )
}

export function StepsTimeline({
  steps,
  live,
  seconds,
}: {
  steps: StepPart[]
  live: boolean
  seconds: number | null
}): ReactNode {
  const t = useTranslations('assistant.steps')
  const [expanded, setExpanded] = useState(false)
  const open = live || expanded
  const newest = steps.length - 1

  return (
    <div className="flex flex-col gap-2">
      {live ? null : (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((value) => !value)}
          className="flex w-fit cursor-pointer items-center gap-1.5 rounded-medium border-0 bg-transparent p-0 text-body-small text-fg-muted hover:text-fg-default"
        >
          <span
            className={cn(
              'transition-transform duration-[var(--duration-fast)] ease-[var(--easing)]',
              expanded ? 'rotate-90' : null,
            )}
          >
            <IconChevronRight />
          </span>
          {seconds === null
            ? t('summary', { count: steps.length })
            : t('summaryTimed', { count: steps.length, seconds })}
        </button>
      )}
      {open ? (
        <ul className={cn('m-0 list-none p-0', live ? null : 'step-unfold')}>
          {steps.map((step, index) => (
            <StepRow
              key={step.seq}
              step={step}
              status={statusOf(step, live && index === newest)}
              last={index === newest}
            />
          ))}
        </ul>
      ) : null}
    </div>
  )
}
