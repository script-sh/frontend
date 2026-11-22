'use client'

import { useLocale, useTranslations } from 'next-intl'
import { type FormEvent, type ReactNode, useState } from 'react'
import type { UserResponse } from '@/features/session'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { formatRelative } from '@/shared/lib/format/date'
import type { ApiError } from '@/shared/lib/http/api-error'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { ConfirmDialog } from '@/shared/ui/confirm-dialog'
import { Field } from '@/shared/ui/field'
import { Flash } from '@/shared/ui/flash'
import { IconCheck, IconCopy } from '@/shared/ui/icon'
import { Input } from '@/shared/ui/input'
import { Skeleton } from '@/shared/ui/skeleton'
import type { AccessToken } from '../api/access-tokens'
import { useAccessTokens } from '../model/use-access-tokens'
import { ProofDialog } from './proof-dialog'

function useClipboard(): { copied: boolean; copy(text: string): void } {
  const [copied, setCopied] = useState(false)
  return {
    copied,
    copy: (text) => {
      const clipboard: Clipboard | undefined = navigator.clipboard
      if (clipboard === undefined) return
      void clipboard.writeText(text).then(() => setCopied(true))
    },
  }
}

function Revealed({
  name,
  secret,
  onDone,
}: {
  name: string
  secret: string
  onDone(): void
}): ReactNode {
  const t = useTranslations('account.tokens')
  const { copied, copy } = useClipboard()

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
        <Button
          size="small"
          onClick={() => copy(secret)}
          leadingIcon={copied ? <IconCheck /> : <IconCopy />}
        >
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

function TokenRow({
  token,
  revoking,
  onRevoke,
}: {
  token: AccessToken
  revoking: boolean
  onRevoke(): void
}): ReactNode {
  const t = useTranslations('account.tokens')
  const root = useTranslations()
  const locale = useLocale()
  const [confirming, setConfirming] = useState(false)
  const revoked = token.revoked_at !== null

  return (
    <li className="flex flex-wrap items-center gap-3 px-4 py-3">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex items-center gap-2">
          <span className="truncate text-body-medium text-weight-medium">{token.name}</span>
          {revoked ? <Badge>{t('revoked')}</Badge> : null}
        </span>
        <span className="text-body-small text-fg-subtle">
          <code className="font-mono">{token.prefix}…</code>
          {' · '}
          {t('created', { time: formatRelative(token.created_at, locale) })}
          {' · '}
          {token.last_used_at === null
            ? t('neverUsed')
            : t('lastUsed', { time: formatRelative(token.last_used_at, locale) })}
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

export function AccessTokensSection({ user }: { user: UserResponse }): ReactNode {
  const t = useTranslations('account.tokens')
  const root = useTranslations()
  const view = useAccessTokens()
  const [name, setName] = useState('')

  const messageOf = (error: ApiError): string =>
    error.code === 'token_limit' ? t('limit') : translateKey(root, errorCopyKey(error, 'generic'))

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    if (name.trim() === '') return
    view.create(name.trim(), () => setName(''))
  }

  return (
    <section className="flex flex-col gap-4 rounded-large border border-border-default bg-default p-5 shadow-[var(--shadow-resting-medium)] sm:p-6">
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

      <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="min-w-0 flex-1">
          <Field
            label={t('name')}
            error={view.createError === null ? undefined : messageOf(view.createError)}
          >
            <Input
              value={name}
              maxLength={60}
              placeholder={t('namePlaceholder')}
              autoComplete="off"
              onChange={(event) => setName(event.target.value)}
            />
          </Field>
        </div>
        <div>
          <span aria-hidden="true" className="invisible mb-1.5 hidden text-body-medium sm:block">
            {t('create')}
          </span>
          <Button type="submit" size="large" disabled={name.trim() === ''}>
            {t('create')}
          </Button>
        </div>
      </form>

      {view.loadError !== null ? (
        <Flash tone="danger">
          <div className="flex flex-col items-start gap-3">
            <span>{messageOf(view.loadError)}</span>
            <Button onClick={view.retry}>{root('errors.tryAgain')}</Button>
          </div>
        </Flash>
      ) : view.tokens === undefined ? (
        <Skeleton height={64} radius="medium" />
      ) : view.tokens.length === 0 ? (
        <p className="m-0 text-body-medium text-fg-subtle">{t('empty')}</p>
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
      <ProofDialog gate={view.gate} user={user} />
    </section>
  )
}
