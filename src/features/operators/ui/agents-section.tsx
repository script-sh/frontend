'use client'

import { useLocale, useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { useAssistantState, useAssistantSwitch } from '@/features/assistant'
import { env } from '@/shared/config/env'
import { routes } from '@/shared/config/routes'
import { useRouter } from '@/shared/i18n/navigation'
import { translateKey } from '@/shared/i18n/translate-key'
import { formatRelative } from '@/shared/lib/format/date'
import { type Brand, BrandLogo } from '@/shared/ui/brand-logo'
import { Button } from '@/shared/ui/button'
import { ConfirmDialog } from '@/shared/ui/confirm-dialog'
import { CopyBlock } from '@/shared/ui/copy-block'
import { Dialog } from '@/shared/ui/dialog'
import { Flash } from '@/shared/ui/flash'
import { HelpTip } from '@/shared/ui/help-tip'
import {
  IconBot,
  IconCircleCheck,
  IconKebab,
  IconPause,
  IconPencil,
  IconPlay,
  IconPlus,
  IconTrash,
} from '@/shared/ui/icon'
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/shared/ui/menu'
import { Segmented } from '@/shared/ui/segmented'
import { Skeleton } from '@/shared/ui/skeleton'
import type { Operator, Risk } from '../api/operators'
import { connectSnippets } from '../model/connect-snippets'
import { operatorErrorKey } from '../model/error-key'
import { createRequest, emptyForm, lastUsed } from '../model/operator-form'
import {
  asApiError,
  useCreateOperator,
  useFreeze,
  useOperatorActions,
  useOperators,
} from '../model/use-operators'

type AgentRisk = Extract<Risk, 'read' | 'propose'>

type Client = 'claudeCode' | 'claudeDesktop' | 'other'

const CLIENT_BRAND: Record<Client, Brand | null> = {
  claudeCode: 'claudeCode',
  claudeDesktop: 'claude',
  other: 'mcp',
}

const CLIENTS: readonly Client[] = ['claudeCode', 'claudeDesktop', 'other']

const STATE_DOT: Record<Operator['state'], string> = {
  active: 'bg-[var(--fgColor-success)]',
  paused: 'bg-[var(--fgColor-attention)]',
  revoked: 'bg-[var(--chart-neutral)]',
}

function uniqueName(base: string, taken: readonly Operator[]): string {
  const names = new Set(taken.map((operator) => operator.name))
  if (!names.has(base)) return base
  let index = 2
  while (names.has(`${base} ${index}`)) index += 1
  return `${base} ${index}`
}

function operatorBrand(operator: Operator): Brand | null {
  if (operator.kind === 'assistant') return 'scriptsh'
  const name = operator.name.toLowerCase()
  if (name.includes('claude code')) return 'claudeCode'
  if (name.includes('claude')) return 'claude'
  if (name.includes('cursor')) return 'cursor'
  return 'mcp'
}

function ConnectDialog({
  workspaceId,
  open,
  onOpenChange,
  operators,
}: {
  workspaceId: string
  open: boolean
  onOpenChange(open: boolean): void
  operators: readonly Operator[]
}): ReactNode {
  const t = useTranslations('aiSettings.agents')
  const common = useTranslations('common')
  const copy = useTranslations('common.copy')
  const root = useTranslations()
  const create = useCreateOperator(workspaceId)
  const [client, setClient] = useState<Client | null>(null)
  const [risk, setRisk] = useState<AgentRisk>('read')
  const error = asApiError(create.error)
  const label = client === null ? '' : t(`clients.${client}`)
  const name = client === null ? '' : uniqueName(label, operators)

  const close = (next: boolean): void => {
    if (!next) {
      create.reset()
      setClient(null)
      setRisk('read')
    }
    onOpenChange(next)
  }

  if (create.data !== undefined && client !== null) {
    const snippets = connectSnippets(create.data.secret, env.mcpUrl)
    return (
      <Dialog
        open={open}
        onOpenChange={close}
        title={t('connected', { name: label })}
        closeLabel={common('close')}
        icon={<IconCircleCheck size={24} className="mt-1 text-fg-success" />}
        size="medium"
        footer={
          <Button variant="primary" onClick={() => close(false)}>
            {t('done')}
          </Button>
        }
      >
        <div className="flex flex-col gap-4">
          {client === 'other' ? (
            <>
              <div className="flex flex-col gap-1.5">
                <span className="text-body-small text-fg-muted">{t('address')}</span>
                <CopyBlock value={snippets.address} label={copy('url')} layout="wrap" />
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-body-small text-fg-muted">{t('key')}</span>
                <CopyBlock value={create.data.secret} label={copy('key')} layout="wrap" />
              </div>
            </>
          ) : (
            <div className="flex flex-col gap-1.5">
              <span className="text-body-small text-fg-muted">
                {client === 'claudeCode' ? t('runInTerminal') : t('pasteConfig')}
              </span>
              <CopyBlock
                value={client === 'claudeCode' ? snippets.claudeCode : snippets.desktop}
                label={copy(client === 'claudeCode' ? 'claudeCode' : 'desktop')}
                layout="scroll"
              />
            </div>
          )}
          {snippets.known ? null : (
            <span className="text-body-small text-fg-attention">{t('askAddress')}</span>
          )}
          <span className="text-body-small text-fg-muted">{t('shownOnce')}</span>
        </div>
      </Dialog>
    )
  }

  if (client === null) {
    return (
      <Dialog
        open={open}
        onOpenChange={close}
        title={t('connectTitle')}
        closeLabel={common('close')}
        size="medium"
      >
        <ul className="m-0 grid list-none grid-cols-3 gap-3 p-0">
          {CLIENTS.map((item) => (
            <li key={item}>
              <button
                type="button"
                onClick={() => setClient(item)}
                className="flex h-full w-full flex-col items-start gap-3 rounded-large border border-border-default bg-default p-4 text-left transition-colors duration-[var(--duration-fast)] hover:border-[var(--borderColor-accent-emphasis)] hover:bg-hover focus-visible:outline-2"
              >
                <BrandLogo
                  brand={CLIENT_BRAND[item]}
                  fallback={t(`clients.${item}`)}
                  size="large"
                />
                <span className="text-body-medium text-weight-semibold">
                  {t(`clients.${item}`)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </Dialog>
    )
  }

  return (
    <Dialog
      open={open}
      onOpenChange={close}
      title={t('connectKind', { name: label })}
      closeLabel={common('close')}
      icon={<BrandLogo brand={CLIENT_BRAND[client]} fallback={label} size="large" />}
      footer={
        <>
          <Button onClick={() => setClient(null)}>{common('cancel')}</Button>
          <Button
            variant="primary"
            loading={create.isPending}
            onClick={() => create.mutate(createRequest({ ...emptyForm(), name, risk }))}
          >
            {t('connect')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <span className="text-body-medium text-weight-medium">{t('can')}</span>
        <Segmented
          label={t('can')}
          value={risk}
          options={[
            { value: 'read', label: t('risks.read') },
            { value: 'propose', label: t('risks.propose') },
          ]}
          onChange={(next) => setRisk(next === 'propose' ? 'propose' : 'read')}
        />
        <span className="text-body-small text-fg-muted">{t(`riskHint.${risk}`)}</span>
        {error === null ? null : (
          <Flash tone="danger">{translateKey(root, operatorErrorKey(error))}</Flash>
        )}
      </div>
    </Dialog>
  )
}

function AgentRow({
  workspaceId,
  operator,
  canEdit,
}: {
  workspaceId: string
  operator: Operator
  canEdit: boolean
}): ReactNode {
  const t = useTranslations('aiSettings.agents')
  const root = useTranslations()
  const locale = useLocale()
  const router = useRouter()
  const actions = useOperatorActions(workspaceId, operator.id)
  const turnOff = useAssistantSwitch(workspaceId)
  const [revoking, setRevoking] = useState(false)
  const assistant = operator.kind === 'assistant'
  const used = lastUsed(operator)
  const name = assistant ? t('assistant') : operator.name
  const error =
    asApiError(actions.pause.error) ??
    asApiError(actions.resume.error) ??
    asApiError(actions.revoke.error) ??
    asApiError(turnOff.error)
  const open = (): void => router.push(routes.operator(workspaceId, operator.id))

  return (
    <li className="group flex flex-col gap-1 px-4 py-3 hover:bg-hover">
      <div className="flex items-center gap-3">
        <BrandLogo brand={operatorBrand(operator)} fallback={name} />
        <button
          type="button"
          onClick={open}
          className="flex min-w-0 flex-1 flex-col text-left focus-visible:outline-2"
        >
          <span className="flex items-center gap-2">
            <span className="truncate text-body-medium text-weight-medium">{name}</span>
            {assistant ? (
              <span className="rounded-full bg-accent-muted px-2 py-0.5 text-body-small text-fg-accent">
                {t('builtIn')}
              </span>
            ) : null}
          </span>
          <span className="truncate text-body-small text-fg-muted">
            {assistant
              ? t('worksInChats')
              : [
                  operator.keys.find((key) => key.revoked_at === null)?.prefix ?? null,
                  used === null
                    ? t('neverUsed')
                    : t('usedAt', { time: formatRelative(used, locale) }),
                ]
                  .filter((part) => part !== null)
                  .join(' · ')}
          </span>
        </button>
        <span className="hidden shrink-0 text-body-small text-fg-muted sm:block">
          {t(`risks.${operator.risk_ceiling === 'read' ? 'read' : 'propose'}`)}
        </span>
        <span className="inline-flex w-24 shrink-0 items-center gap-2 text-body-small">
          <span aria-hidden="true" className={`size-2 rounded-full ${STATE_DOT[operator.state]}`} />
          {t(`states.${operator.state}`)}
        </span>
        {canEdit && operator.state !== 'revoked' ? (
          <Menu>
            <MenuTrigger
              aria-label={t('actions', { name })}
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-medium text-fg-muted opacity-0 transition-opacity hover:bg-hover hover:text-fg-default focus-visible:opacity-100 group-hover:opacity-100 data-[state=open]:opacity-100"
            >
              <IconKebab />
            </MenuTrigger>
            <MenuContent align="end">
              <MenuItem onSelect={open}>
                <IconPencil size={16} />
                {t('manage')}
              </MenuItem>
              {operator.state === 'paused' ? (
                <MenuItem onSelect={() => actions.resume.mutate()}>
                  <IconPlay size={16} />
                  {t('resume')}
                </MenuItem>
              ) : (
                <MenuItem onSelect={() => actions.pause.mutate()}>
                  <IconPause size={16} />
                  {t('pause')}
                </MenuItem>
              )}
              <MenuSeparator />
              <MenuItem className="text-fg-danger" onSelect={() => setRevoking(true)}>
                <IconTrash size={16} />
                {assistant ? t('turnOffAssistant') : t('revoke')}
              </MenuItem>
            </MenuContent>
          </Menu>
        ) : null}
      </div>
      {error === null ? null : (
        <span className="pl-11 text-body-small text-fg-danger">
          {translateKey(root, operatorErrorKey(error))}
        </span>
      )}
      <ConfirmDialog
        open={revoking}
        onOpenChange={setRevoking}
        title={assistant ? t('turnOffTitle') : t('revokeTitle', { name })}
        description={assistant ? t('turnOffBody') : t('revokeBody')}
        confirmLabel={assistant ? t('turnOffAssistant') : t('revoke')}
        cancelLabel={root('common.cancel')}
        onConfirm={() => {
          setRevoking(false)
          if (assistant) turnOff.mutate(false)
          else actions.revoke.mutate()
        }}
      />
    </li>
  )
}

export function AgentsSection({
  workspaceId,
  canEdit,
}: {
  workspaceId: string
  canEdit: boolean
}): ReactNode {
  const t = useTranslations('aiSettings.agents')
  const root = useTranslations()
  const operators = useOperators(workspaceId)
  const assistant = useAssistantState(workspaceId)
  const freeze = useFreeze(workspaceId)
  const turnOn = useAssistantSwitch(workspaceId)
  const [connecting, setConnecting] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const error = asApiError(operators.error)
  const items = operators.data?.items
  const live = (items ?? []).filter((operator) => operator.state !== 'revoked')
  const frozen = operators.data?.frozen === true
  const assistantOff = assistant.data?.enabled === false
  const ordered =
    items === undefined
      ? []
      : [...items].sort((left, right) => {
          const rank = (operator: Operator): number =>
            operator.state === 'revoked' ? 2 : operator.kind === 'assistant' ? 0 : 1
          return rank(left) - rank(right)
        })

  return (
    <section aria-labelledby="agents-heading" className="flex flex-col gap-4">
      <header className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="grid size-10 shrink-0 place-items-center rounded-large border border-[var(--borderColor-accent-muted)] bg-accent-muted text-fg-accent"
        >
          <IconBot size={20} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="flex items-center gap-1.5">
            <h2 id="agents-heading" className="m-0 text-title-small">
              {t('title')}
            </h2>
            <HelpTip label={t('helpLabel')}>{t('help')}</HelpTip>
          </span>
          <span className="truncate text-body-small text-fg-muted">{t('caption')}</span>
        </div>
        {canEdit ? (
          <div className="flex shrink-0 items-center gap-2">
            {live.length > 0 ? (
              frozen ? (
                <Button
                  size="small"
                  loading={freeze.isPending}
                  onClick={() => freeze.mutate(false)}
                >
                  <IconPlay />
                  {t('resumeAll')}
                </Button>
              ) : (
                <Button size="small" onClick={() => setConfirming(true)}>
                  <IconPause />
                  {t('pauseAll')}
                </Button>
              )
            ) : null}
            <Button variant="primary" size="small" onClick={() => setConnecting(true)}>
              <IconPlus />
              {t('connectAgent')}
            </Button>
          </div>
        ) : null}
      </header>
      {frozen ? <Flash tone="warning">{t('frozen')}</Flash> : null}
      {items === undefined ? (
        error === null ? (
          <Skeleton height={96} radius="medium" />
        ) : (
          <Flash tone="danger">
            <span>{translateKey(root, operatorErrorKey(error))}</span>
            <Button size="small" onClick={() => void operators.refetch()}>
              {t('retry')}
            </Button>
          </Flash>
        )
      ) : (
        <ul className="m-0 flex list-none flex-col divide-y divide-[var(--borderColor-muted)] overflow-hidden rounded-large border border-border-default bg-default p-0">
          {assistantOff ? (
            <li className="flex items-center gap-3 px-4 py-3">
              <BrandLogo brand="scriptsh" fallback={t('assistant')} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-body-medium text-weight-medium">{t('assistant')}</span>
                <span className="text-body-small text-fg-muted">{t('assistantOff')}</span>
              </span>
              {canEdit ? (
                <Button size="small" loading={turnOn.isPending} onClick={() => turnOn.mutate(true)}>
                  {t('turnOn')}
                </Button>
              ) : null}
            </li>
          ) : null}
          {ordered.map((operator) => (
            <AgentRow
              key={operator.id}
              workspaceId={workspaceId}
              operator={operator}
              canEdit={canEdit}
            />
          ))}
          {ordered.length === 0 && !assistantOff ? (
            <li className="px-4 py-6 text-center text-body-small text-fg-muted">{t('empty')}</li>
          ) : null}
        </ul>
      )}
      {canEdit ? (
        <>
          <ConnectDialog
            workspaceId={workspaceId}
            open={connecting}
            onOpenChange={setConnecting}
            operators={items ?? []}
          />
          <ConfirmDialog
            open={confirming}
            onOpenChange={setConfirming}
            title={t('pauseAllTitle', { count: live.length })}
            description={t('pauseAllBody')}
            confirmLabel={t('pauseAll')}
            cancelLabel={root('common.cancel')}
            onConfirm={() => {
              setConfirming(false)
              freeze.mutate(true)
            }}
          />
        </>
      ) : null}
    </section>
  )
}
