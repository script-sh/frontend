'use client'

import Image from 'next/image'
import { useLocale, useTranslations } from 'next-intl'
import QRCode from 'qrcode'
import { type FormEvent, type ReactNode, useEffect, useState } from 'react'
import type { UserResponse } from '@/features/session'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { formatRelative } from '@/shared/lib/format/date'
import type { ApiError } from '@/shared/lib/http/api-error'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Field } from '@/shared/ui/field'
import { Flash } from '@/shared/ui/flash'
import { IconCheck, IconCopy } from '@/shared/ui/icon'
import { Input } from '@/shared/ui/input'
import { Skeleton } from '@/shared/ui/skeleton'
import type { MfaSetup } from '../api/mfa'
import { recoveryCodesFile, saveText } from '../model/recovery-codes'
import { type MfaAction, useMfa } from '../model/use-mfa'
import { ProofDialog } from './proof-dialog'

const SECTION =
  'flex flex-col gap-4 rounded-large border border-border-default bg-default p-5 shadow-[var(--shadow-resting-medium)] sm:p-6'

function useErrorText(error: ApiError | null): string | undefined {
  const t = useTranslations()
  return error === null ? undefined : translateKey(t, errorCopyKey(error, 'mfa'))
}

function QrImage({ uri }: { uri: string }): ReactNode {
  const t = useTranslations('account.mfa')
  const [src, setSrc] = useState<string | null>(null)

  useEffect(() => {
    let live = true
    void QRCode.toDataURL(uri, { margin: 1, width: 176 }).then((url) => {
      if (live) setSrc(url)
    })
    return () => {
      live = false
    }
  }, [uri])

  if (src === null) return <Skeleton className="size-44 rounded-medium" />
  return (
    <Image
      unoptimized
      src={src}
      alt={t('qrAlt')}
      width={176}
      height={176}
      className="rounded-medium border border-border-default"
    />
  )
}

function CodeForm({
  label,
  submit,
  pending,
  error,
  autoFocus = false,
  actions,
}: {
  label: string
  submit(code: string, action: MfaAction): void
  pending: MfaAction | null
  error: ApiError | null
  autoFocus?: boolean
  actions: readonly {
    action: MfaAction
    label: string
    variant: 'primary' | 'default' | 'danger'
  }[]
}): ReactNode {
  const [code, setCode] = useState('')
  const errorText = useErrorText(error)
  const ready = code.trim().length >= 6

  const onSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    const first = actions[0]
    if (ready && first !== undefined) submit(code, first.action)
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      <div className="max-w-xs">
        <Field label={label} error={errorText}>
          <Input
            value={code}
            onChange={(event) => setCode(event.target.value)}
            autoComplete="one-time-code"
            spellCheck={false}
            maxLength={32}
            monospace
            autoFocus={autoFocus}
          />
        </Field>
      </div>
      <div className="flex flex-wrap gap-2">
        {actions.map(({ action, label: text, variant }, index) => (
          <Button
            key={action}
            type={index === 0 ? 'submit' : 'button'}
            variant={variant}
            disabled={!ready || pending !== null}
            loading={pending === action}
            onClick={index === 0 ? undefined : () => submit(code, action)}
          >
            {text}
          </Button>
        ))}
      </div>
    </form>
  )
}

function SetupPanel({
  setup,
  onEnable,
  onCancel,
  pending,
  error,
}: {
  setup: MfaSetup
  onEnable(code: string): void
  onCancel(): void
  pending: MfaAction | null
  error: ApiError | null
}): ReactNode {
  const t = useTranslations('account.mfa')
  return (
    <div className="flex flex-col gap-4 rounded-large border border-border-default p-4">
      <div className="flex flex-wrap items-start gap-5">
        <QrImage uri={setup.otpauth_uri} />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <span className="text-body-medium text-weight-medium">{t('scanTitle')}</span>
          <span className="text-body-small text-fg-muted">{t('scanBody')}</span>
          <code className="break-all rounded-medium bg-muted px-3 py-2 font-mono text-body-small">
            {setup.secret}
          </code>
        </div>
      </div>
      <CodeForm
        label={t('confirmLabel')}
        submit={(code) => onEnable(code)}
        pending={pending}
        error={error}
        autoFocus
        actions={[{ action: 'enable', label: t('confirm'), variant: 'primary' }]}
      />
      <div>
        <Button variant="invisible" size="small" onClick={onCancel}>
          {t('cancel')}
        </Button>
      </div>
    </div>
  )
}

function RecoveryCodes({ codes, onDone }: { codes: string[]; onDone(): void }): ReactNode {
  const t = useTranslations('account.mfa')
  const [copied, setCopied] = useState(false)
  const text = recoveryCodesFile(codes)
  const copy = (): void => {
    const clipboard: Clipboard | undefined = navigator.clipboard
    if (clipboard === undefined) return
    void clipboard.writeText(text).then(() => setCopied(true))
  }
  return (
    <div
      aria-live="polite"
      className="flex flex-col gap-3 rounded-large border border-[var(--borderColor-success-muted)] bg-success-muted p-4"
    >
      <div className="flex flex-col gap-1">
        <span className="text-body-medium text-weight-medium">{t('codesTitle')}</span>
        <span className="text-body-small text-fg-muted">{t('codesBody')}</span>
      </div>
      <ul className="m-0 grid list-none grid-cols-2 gap-x-6 gap-y-1 p-0 font-mono text-body-small">
        {codes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button size="small" onClick={copy} leadingIcon={copied ? <IconCheck /> : <IconCopy />}>
          {copied ? t('copied') : t('copy')}
        </Button>
        <Button size="small" onClick={() => saveText('script-sh-recovery-codes.txt', text)}>
          {t('download')}
        </Button>
        <Button size="small" variant="primary" onClick={onDone}>
          {t('done')}
        </Button>
      </div>
    </div>
  )
}

export function MfaSection({ user }: { user: UserResponse }): ReactNode {
  const t = useTranslations('account.mfa')
  const locale = useLocale()
  const view = useMfa()
  const startError = useErrorText(view.startError)

  return (
    <section className={SECTION}>
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <h2 className="m-0 text-title-small">{t('section')}</h2>
          {view.status?.enabled ? <Badge tone="success">{t('on')}</Badge> : null}
        </div>
        <p className="m-0 text-body-small text-fg-muted">{t('intro')}</p>
      </div>

      {view.recoveryCodes !== null ? (
        <RecoveryCodes codes={view.recoveryCodes} onDone={view.dismissRecoveryCodes} />
      ) : null}

      {view.loadError !== null ? <Flash tone="danger">{t('loadFailed')}</Flash> : null}
      {view.status === undefined && view.loadError === null ? (
        <Skeleton className="h-10 w-48 rounded-medium" />
      ) : null}

      {view.status !== undefined && !view.status.enabled && view.setup === null ? (
        <div className="flex flex-col gap-2">
          {startError === undefined ? null : <Flash tone="danger">{startError}</Flash>}
          <div>
            <Button variant="primary" onClick={view.begin}>
              {t('setUp')}
            </Button>
          </div>
        </div>
      ) : null}

      {view.setup !== null ? (
        <SetupPanel
          setup={view.setup}
          onEnable={(code) => view.run('enable', code)}
          onCancel={view.cancelSetup}
          pending={view.pendingAction}
          error={view.actionError}
        />
      ) : null}

      {view.status?.enabled ? (
        <div className="flex flex-col gap-4">
          <p className="m-0 text-body-small text-fg-muted">
            {t('enabledSince', {
              when:
                view.status.enabled_at === null
                  ? ''
                  : formatRelative(view.status.enabled_at, locale),
              count: view.status.recovery_codes_left,
            })}
          </p>
          <CodeForm
            label={t('manageLabel')}
            submit={(code, action) => view.run(action, code)}
            pending={view.pendingAction}
            error={view.actionError}
            actions={[
              { action: 'replace', label: t('replaceCodes'), variant: 'default' },
              { action: 'disable', label: t('turnOff'), variant: 'danger' },
            ]}
          />
        </div>
      ) : null}
      <ProofDialog gate={view.gate} user={user} />
    </section>
  )
}
