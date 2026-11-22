'use client'

import { useLocale, useTranslations } from 'next-intl'
import { type FormEvent, type ReactNode, useState } from 'react'
import { translateKey } from '@/shared/i18n/translate-key'
import { formatRelative } from '@/shared/lib/format/date'
import type { ApiError } from '@/shared/lib/http/api-error'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { ConfirmDialog } from '@/shared/ui/confirm-dialog'
import { Field } from '@/shared/ui/field'
import { Flash } from '@/shared/ui/flash'
import { IconCheck, IconCopy } from '@/shared/ui/icon'
import { Input } from '@/shared/ui/input'
import { Select } from '@/shared/ui/select'
import { Skeleton } from '@/shared/ui/skeleton'
import type { MachineToken, PlaybookChoice } from '../api/machine-tokens'
import { workspaceErrorKey } from '../model/error-message'
import {
  EXPIRY_CHOICES,
  type ExpiryChoice,
  machineTokenRequest,
  type TokenScope,
} from '../model/machine-token-request'
import { useMachineTokens } from '../model/use-machine-tokens'

const SECTION =
  'flex flex-col gap-4 rounded-large border border-border-default bg-default p-5 shadow-[var(--shadow-resting-medium)] sm:p-6'

function Revealed({
  name,
  secret,
  onDone,
}: {
  name: string
  secret: string
  onDone(): void
}): ReactNode {
  const t = useTranslations('workspaces.machineTokens')
  const [copied, setCopied] = useState(false)
  const copy = (): void => {
    const clipboard: Clipboard | undefined = navigator.clipboard
    if (clipboard === undefined) return
    void clipboard.writeText(secret).then(() => setCopied(true))
  }

  return (
    <div
      aria-live="polite"
      className="flex flex-col gap-3 rounded-large border border-[var(--borderColor-success-muted)] bg-success-muted p-4"
    >
      <div className="flex flex-col gap-1">
        <span className="text-body-medium text-weight-medium">
          {t('revealTitle')} · {name}
        </span>
        <span className="text-body-small text-fg-muted">{t('revealBody')}</span>
      </div>
      <div
        className="flex items-center gap-3 rounded-medium border py-2 pr-2 pl-3 font-mono text-[13px]"
        style={{
          backgroundColor: 'var(--terminal-bgColor)',
          borderColor: 'var(--terminal-borderColor)',
          color: 'var(--terminal-fgColor)',
        }}
      >
        <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap">{secret}</code>
        <Button size="small" onClick={copy} leadingIcon={copied ? <IconCheck /> : <IconCopy />}>
          {copied ? t('copied') : t('copy')}
        </Button>
      </div>
      <div>
        <Button size="small" onClick={onDone}>
          {t('done')}
        </Button>
      </div>
    </div>
  )
}

function scopeLine(token: MachineToken, t: ReturnType<typeof useTranslations>): string {
  if (token.all_playbooks) return t('scopeAll')
  if (token.playbooks.length === 0) return t('scopeNone')
  return token.playbooks.map((playbook) => playbook.title).join(', ')
}

function TokenRow({
  token,
  revoking,
  onRevoke,
}: {
  token: MachineToken
  revoking: boolean
  onRevoke(): void
}): ReactNode {
  const t = useTranslations('workspaces.machineTokens')
  const root = useTranslations()
  const locale = useLocale()
  const [confirming, setConfirming] = useState(false)
  const revoked = token.revoked_at !== null
  const expired =
    !revoked && token.expires_at !== null && Date.parse(token.expires_at) <= Date.now()

  return (
    <li className="flex flex-wrap items-center gap-3 px-4 py-3">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex items-center gap-2">
          <span className="truncate text-body-medium text-weight-medium">{token.name}</span>
          {revoked ? <Badge>{t('revoked')}</Badge> : null}
          {expired ? <Badge>{t('expired')}</Badge> : null}
        </span>
        <span className="truncate text-body-small text-fg-muted">{scopeLine(token, t)}</span>
        <span className="text-body-small text-fg-subtle">
          <code className="font-mono">{token.prefix}…</code>
          {' · '}
          {token.created_by === null
            ? t('created', { time: formatRelative(token.created_at, locale) })
            : t('createdBy', {
                name: token.created_by,
                time: formatRelative(token.created_at, locale),
              })}
          {' · '}
          {token.last_used_at === null
            ? t('neverUsed')
            : t('lastUsed', { time: formatRelative(token.last_used_at, locale) })}
          {token.expires_at === null || revoked || expired
            ? null
            : ` · ${t('expires', { time: formatRelative(token.expires_at, locale) })}`}
        </span>
      </div>
      {revoked ? null : (
        <Button
          size="small"
          variant="danger"
          loading={revoking}
          onClick={() => setConfirming(true)}
        >
          {t('revoke')}
        </Button>
      )}
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={t('revokeTitle', { name: token.name })}
        description={t('revokeBody')}
        confirmLabel={t('revoke')}
        cancelLabel={root('common.cancel')}
        tone="danger"
        onConfirm={() => {
          setConfirming(false)
          onRevoke()
        }}
      />
    </li>
  )
}

function ScopePicker({
  choices,
  chosen,
  onToggle,
}: {
  choices: PlaybookChoice[] | undefined
  chosen: readonly string[]
  onToggle(id: string): void
}): ReactNode {
  const t = useTranslations('workspaces.machineTokens')
  if (choices === undefined) return <Skeleton height={48} radius="medium" />
  if (choices.length === 0) {
    return <p className="m-0 text-body-small text-fg-subtle">{t('noPlaybooks')}</p>
  }
  return (
    <fieldset className="m-0 flex max-h-56 flex-col gap-2 overflow-y-auto rounded-medium border border-border-default p-3">
      <legend className="sr-only">{t('choose')}</legend>
      {choices.map((choice) => (
        <label key={choice.id} className="flex cursor-pointer items-center gap-2 text-body-medium">
          <input
            type="checkbox"
            className="size-4 accent-[var(--fgColor-default)]"
            checked={chosen.includes(choice.id)}
            onChange={() => onToggle(choice.id)}
          />
          <span className="truncate">{choice.title}</span>
        </label>
      ))}
    </fieldset>
  )
}

export function MachineTokensSection({ workspaceId }: { workspaceId: string }): ReactNode {
  const t = useTranslations('workspaces.machineTokens')
  const root = useTranslations()
  const view = useMachineTokens(workspaceId)
  const [name, setName] = useState('')
  const [scopeKind, setScopeKind] = useState<TokenScope['kind']>('all')
  const [chosen, setChosen] = useState<readonly string[]>([])
  const [expiry, setExpiry] = useState<ExpiryChoice>(null)

  const scope: TokenScope =
    scopeKind === 'all' ? { kind: 'all' } : { kind: 'chosen', playbookIds: chosen }
  const request = machineTokenRequest(name, scope, expiry)
  const message = (error: ApiError | null): string | undefined =>
    error === null ? undefined : translateKey(root, workspaceErrorKey(error))

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    if (request === null) return
    view.create(request, () => {
      setName('')
      setChosen([])
    })
  }
  const toggle = (id: string): void =>
    setChosen((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    )

  return (
    <section className={SECTION}>
      <div className="flex flex-col gap-1">
        <h2 className="m-0 text-title-small">{t('section')}</h2>
        <p className="m-0 text-body-small text-fg-muted">{t('intro')}</p>
      </div>

      {view.revealed === null ? null : (
        <Revealed
          name={view.revealed.name}
          secret={view.revealed.secret}
          onDone={view.dismissRevealed}
        />
      )}

      <form onSubmit={submit} className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
          <div className="min-w-0 flex-1">
            <Field label={t('name')} error={message(view.createError)}>
              <Input
                value={name}
                maxLength={60}
                placeholder={t('namePlaceholder')}
                autoComplete="off"
                onChange={(event) => setName(event.target.value)}
              />
            </Field>
          </div>
          <div className="w-48">
            <Field label={t('scope')}>
              <Select
                size="large"
                value={scopeKind}
                options={[
                  { value: 'all', label: t('scopeAll') },
                  { value: 'chosen', label: t('scopeChosen') },
                ]}
                onChange={(event) => setScopeKind(event.target.value as TokenScope['kind'])}
              />
            </Field>
          </div>
          <div className="w-40">
            <Field label={t('expiry')}>
              <Select
                size="large"
                value={expiry === null ? 'never' : String(expiry)}
                options={EXPIRY_CHOICES.map((choice) => ({
                  value: choice === null ? 'never' : String(choice),
                  label: choice === null ? t('never') : t('days', { days: choice }),
                }))}
                onChange={(event) =>
                  setExpiry(
                    event.target.value === 'never'
                      ? null
                      : (Number(event.target.value) as ExpiryChoice),
                  )
                }
              />
            </Field>
          </div>
        </div>
        {scopeKind === 'chosen' ? (
          <ScopePicker choices={view.choices} chosen={chosen} onToggle={toggle} />
        ) : null}
        <div>
          <Button type="submit" loading={view.creating} disabled={request === null}>
            {t('create')}
          </Button>
        </div>
      </form>

      {view.loadError !== null ? (
        <Flash tone="danger">
          <div className="flex flex-col items-start gap-3">
            <span>{message(view.loadError)}</span>
            <Button onClick={view.retry}>{root('errors.tryAgain')}</Button>
          </div>
        </Flash>
      ) : view.tokens === undefined ? (
        <Skeleton height={64} radius="medium" />
      ) : view.tokens.length === 0 ? (
        <div className="flex flex-col gap-1">
          <p className="m-0 text-body-small text-fg-default">{t('empty')}</p>
          <p className="m-0 text-body-small text-fg-muted">{t('emptyHint')}</p>
        </div>
      ) : (
        <ul className="m-0 flex list-none flex-col divide-y divide-[var(--borderColor-muted)] rounded-medium border border-border-default p-0">
          {view.tokens.map((token) => (
            <TokenRow
              key={token.id}
              token={token}
              revoking={view.revokingId === token.id}
              onRevoke={() => view.revoke(token.id)}
            />
          ))}
        </ul>
      )}
    </section>
  )
}
