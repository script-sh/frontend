'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type ReactNode, useId, useState } from 'react'
import { routes } from '@/shared/config/routes'
import { cn } from '@/shared/lib/cn'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { IconAlert, IconCheck, IconCopy, IconLock, IconTerminal } from '@/shared/ui/icon'
import { Link } from '@/shared/ui/link'
import { Panel, PanelHeader } from '@/shared/ui/panel'
import { getSigningKey } from '../api/signing-key'
import type { VisibilityValue } from '../api/types'
import {
  checkCommand,
  type PullTarget,
  pullCommand,
  pullCommandWithToken,
  verifiedCommand,
} from '../model/pull-url'
import { versionScriptQueryOptions } from '../model/queries'
import { useCopy } from '../model/use-copy'
import { useReportRuns, useVerifySignature } from '../model/use-report-runs'

const ALPINE_PRECONDITION = 'apk add bash curl'
const DRIFT_CHECK_COMPILER = 6
const ALPINE_VERIFY_PRECONDITION = 'apk add bash curl minisign'

export type PullPanelProps = {
  playbookId: string
  versionId: string
  pullable: boolean
  revokedAt: string | null
  visibility: VisibilityValue
  latestLinkEnabled: boolean
  targets: readonly string[]
  requiredVariables: readonly string[]
}

function Notice({
  title,
  body,
  tone,
}: {
  title: string
  body: string
  tone: 'attention' | 'danger'
}): ReactNode {
  return (
    <div className="flex gap-3 px-5 py-4">
      <span
        className={cn(
          'mt-0.5 inline-flex',
          tone === 'danger' ? 'text-fg-danger' : 'text-fg-attention',
        )}
      >
        <IconAlert />
      </span>
      <div className="flex flex-col gap-1">
        <span className="text-body-medium text-weight-medium">{title}</span>
        <span className="text-body-small text-fg-muted">{body}</span>
      </div>
    </div>
  )
}

function VariablesBlock({ names }: { names: readonly string[] }): ReactNode {
  const t = useTranslations('playbooks.delivery')
  if (names.length === 0) return null
  return (
    <div className="flex flex-col gap-2">
      <p className="m-0 text-body-small text-fg-muted">
        <span className="text-weight-medium text-fg-default">{t('variables.title')}</span>
        {' · '}
        {t('variables.body')}
      </p>
      <Terminal>
        <ul className="m-0 flex list-none flex-col gap-1 px-4 py-3">
          {names.map((name) => (
            <li key={name} className="flex gap-3">
              <span aria-hidden="true" style={{ color: 'var(--terminal-mutedColor)' }}>
                $
              </span>
              <code>
                export {name}=<span style={{ color: 'var(--terminal-mutedColor)' }}>…</span>
              </code>
            </li>
          ))}
        </ul>
      </Terminal>
    </div>
  )
}

export function PublicRunCommand({
  versionId,
  targets,
  requiredVariables,
}: {
  versionId: string
  targets: readonly string[]
  requiredVariables: readonly string[]
}): ReactNode {
  const t = useTranslations('playbooks.delivery')
  return (
    <div className="flex flex-col gap-3">
      {targets.includes('alpine') ? (
        <div className="flex flex-col gap-2">
          <p className="m-0 text-body-small text-fg-muted">{t('alpine.precondition')}</p>
          <Terminal>
            <div className="flex gap-3 px-4 py-3">
              <span aria-hidden="true" style={{ color: 'var(--terminal-mutedColor)' }}>
                $
              </span>
              <code>{ALPINE_PRECONDITION}</code>
            </div>
          </Terminal>
        </div>
      ) : null}
      <VariablesBlock names={requiredVariables} />
      <CommandLine command={pullCommand({ kind: 'pinned', versionId })} />
    </div>
  )
}

function CommandLine({ command }: { command: string }): ReactNode {
  const t = useTranslations('playbooks.delivery')
  const { copied, copy } = useCopy()
  return (
    <Terminal>
      <div className="flex items-start gap-3 py-2 pr-2 pl-4">
        <span aria-hidden="true" className="py-1" style={{ color: 'var(--terminal-promptColor)' }}>
          $
        </span>
        <code className="min-w-0 flex-1 overflow-x-auto whitespace-pre py-1">
          {command.split(' && ').join(' &&\n  ')}
        </code>
        <button
          type="button"
          onClick={() => copy(command)}
          aria-label={t('copy')}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-medium px-2.5 py-1.5 font-sans text-body-small text-weight-medium transition-colors duration-[var(--duration-fast)]"
          style={{
            color: copied ? 'var(--terminal-promptColor)' : 'var(--terminal-fgColor)',
            backgroundColor: 'var(--terminal-borderColor)',
          }}
        >
          {copied ? <IconCheck /> : <IconCopy />}
          {copied ? t('copied') : t('copy')}
        </button>
      </div>
    </Terminal>
  )
}

function Terminal({ children }: { children: ReactNode }): ReactNode {
  return (
    <div
      className="rounded-large border font-mono text-[13px] leading-relaxed"
      style={{
        backgroundColor: 'var(--terminal-bgColor)',
        borderColor: 'var(--terminal-borderColor)',
        color: 'var(--terminal-fgColor)',
      }}
    >
      {children}
    </div>
  )
}

type Mode = 'apply' | 'check'

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: ReadonlyArray<{ value: T; label: string }>
  onChange(next: T): void
}): ReactNode {
  const name = useId()
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="inline-flex w-fit rounded-medium border border-border-default bg-muted p-0.5"
    >
      {options.map((option) => (
        <label
          key={option.value}
          className={cn(
            'cursor-pointer rounded-small px-3 py-1 text-body-small text-weight-medium transition-colors duration-[var(--duration-fast)]',
            'has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2',
            'has-[:focus-visible]:outline-[var(--focus-outlineColor)]',
            value === option.value
              ? 'bg-default text-fg-default shadow-[var(--shadow-resting-small)]'
              : 'text-fg-muted hover:text-fg-default',
          )}
        >
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
            className="sr-only"
          />
          {option.label}
        </label>
      ))}
    </div>
  )
}

function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange(next: boolean): void
  label: string
}): ReactNode {
  return (
    <label
      className={cn(
        'inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1 text-body-small text-weight-medium transition-colors duration-[var(--duration-fast)]',
        'has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--focus-outlineColor)]',
        checked
          ? 'border-[var(--borderColor-accent-emphasis)] bg-accent-muted text-fg-accent'
          : 'border-border-default text-fg-muted hover:text-fg-default',
      )}
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="size-3.5 accent-[var(--fgColor-accent)]"
      />
      {label}
    </label>
  )
}

function CopyInline({ text, label }: { text: string; label: string }): ReactNode {
  const t = useTranslations('playbooks.delivery')
  const { copied, copy } = useCopy()
  return (
    <button
      type="button"
      onClick={() => copy(text)}
      aria-label={label}
      className="inline-flex shrink-0 items-center gap-1 rounded-small px-1.5 py-0.5 text-body-small text-fg-muted hover:bg-neutral-muted hover:text-fg-default"
    >
      {copied ? <IconCheck /> : <IconCopy />}
      {copied ? t('copied') : null}
    </button>
  )
}

function Prerequisite({ children }: { children: ReactNode }): ReactNode {
  return (
    <li className="flex flex-wrap items-center gap-x-2 gap-y-1 text-body-small text-fg-muted">
      <span
        aria-hidden="true"
        className="size-1.5 shrink-0 rounded-full bg-[var(--fgColor-muted)]"
      />
      {children}
    </li>
  )
}

export function PullPanel({
  playbookId,
  versionId,
  pullable,
  revokedAt,
  visibility,
  latestLinkEnabled,
  targets,
  requiredVariables,
}: PullPanelProps): ReactNode {
  const t = useTranslations('playbooks.delivery')
  const [kind, setKind] = useState<PullTarget['kind']>('pinned')
  const [mode, setMode] = useState<Mode>('apply')
  const [token, setToken] = useState(visibility === 'private')
  const script = useQuery({ ...versionScriptQueryOptions(versionId), enabled: pullable })
  const compilerVersion = script.data?.compiler_version ?? null
  const [report, setReport] = useReportRuns()
  const [verify, setVerify] = useVerifySignature()
  const signing = useQuery({
    queryKey: queryKeys.signingKey,
    queryFn: getSigningKey,
    staleTime: 5 * 60_000,
  })

  if (revokedAt !== null) {
    return (
      <Panel as="div" className="overflow-hidden">
        <PanelHeader title={t('title')} />
        <Notice title={t('revoked.title')} body={t('revoked.body')} tone="danger" />
      </Panel>
    )
  }

  if (!pullable) {
    return (
      <Panel as="div" className="overflow-hidden">
        <PanelHeader title={t('title')} />
        <Notice title={t('unchecked.title')} body={t('unchecked.body')} tone="attention" />
      </Panel>
    )
  }

  const switchable = latestLinkEnabled && visibility === 'public'
  const target: PullTarget =
    kind === 'latest' && switchable ? { kind: 'latest', playbookId } : { kind: 'pinned', versionId }
  const publicKey = signing.data?.enabled === true ? signing.data.public_key : null
  const keyId = signing.data?.key_id ?? null
  const checkable = compilerVersion !== null && compilerVersion >= DRIFT_CHECK_COMPILER
  const checking = mode === 'check' && checkable
  const verifying = !checking && verify && publicKey !== null
  const command = checking
    ? checkCommand(target, { token })
    : verifying
      ? verifiedCommand(target, publicKey, { report, token })
      : token
        ? pullCommandWithToken(target, { report })
        : pullCommand(target, { report })
  const alpine = targets.includes('alpine')
    ? verifying
      ? ALPINE_VERIFY_PRECONDITION
      : ALPINE_PRECONDITION
    : null
  const exports = requiredVariables.map((name) => `export ${name}=`).join('\n')

  return (
    <Panel as="div" className="overflow-hidden">
      <div className="flex flex-col gap-4 px-5 py-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="m-0 inline-flex items-center gap-2 text-title-small">
            <span className="text-fg-accent">
              <IconTerminal />
            </span>
            {t('title')}
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            {checkable ? (
              <Segmented<Mode>
                label={t('mode.label')}
                value={mode}
                options={[
                  { value: 'apply', label: t('mode.apply') },
                  { value: 'check', label: t('mode.check') },
                ]}
                onChange={setMode}
              />
            ) : null}
            {switchable ? (
              <Segmented<PullTarget['kind']>
                label={t('form.label')}
                value={kind}
                options={[
                  { value: 'pinned', label: t('form.pinned') },
                  { value: 'latest', label: t('form.latest') },
                ]}
                onChange={setKind}
              />
            ) : null}
          </div>
        </div>

        {alpine !== null || requiredVariables.length > 0 || token ? (
          <div className="flex flex-col gap-1.5">
            <span className="text-body-small text-fg-default text-weight-medium">
              {t('before.title')}
            </span>
            <ul className="m-0 flex list-none flex-col gap-1 p-0">
              {alpine === null ? null : (
                <Prerequisite>
                  {t('before.alpine')}
                  <code className="rounded-small bg-neutral-muted px-1.5 py-0.5 font-mono text-fg-default">
                    {alpine}
                  </code>
                  <CopyInline text={alpine} label={t('before.copyInstall')} />
                </Prerequisite>
              )}
              {requiredVariables.length === 0 ? null : (
                <Prerequisite>
                  {t('before.variables')}
                  {requiredVariables.map((name) => (
                    <code
                      key={name}
                      className="rounded-small bg-neutral-muted px-1.5 py-0.5 font-mono text-fg-default"
                    >
                      export {name}=…
                    </code>
                  ))}
                  <CopyInline text={exports} label={t('before.copyExports')} />
                </Prerequisite>
              )}
              {token ? (
                <Prerequisite>
                  {t('before.token')}
                  <Link href={routes.settings()}>{t('before.tokenLink')}</Link>
                </Prerequisite>
              ) : null}
            </ul>
          </div>
        ) : null}

        <CommandLine command={command} />

        {checking ? <p className="m-0 text-body-small text-fg-muted">{t('check.short')}</p> : null}

        <fieldset className="m-0 flex flex-wrap items-center gap-2 border-0 p-0">
          <legend className="sr-only">{t('options')}</legend>
          {checking ? null : (
            <Switch checked={report} onChange={setReport} label={t('report.label')} />
          )}
          {checking || publicKey === null ? null : (
            <Switch checked={verify} onChange={setVerify} label={t('signature.label')} />
          )}
          {visibility === 'private' ? (
            <Switch checked={token} onChange={setToken} label={t('tokenOption')} />
          ) : null}
        </fieldset>

        {verifying && publicKey !== null ? (
          <p className="m-0 inline-flex flex-wrap items-center gap-2 text-body-small text-fg-muted">
            <IconLock />
            {t('signature.key', { id: keyId ?? '' })}
            <CopyInline text={publicKey} label={t('signature.copyKey')} />
          </p>
        ) : null}

        <details className="group text-body-small text-fg-muted">
          <summary className="cursor-pointer select-none text-fg-accent hover:underline">
            {t('details')}
          </summary>
          <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2 md:grid-cols-[10rem_minmax(0,1fr)]">
            <dt className="text-fg-default text-weight-medium">{t('report.label')}</dt>
            <dd className="m-0">{t('report.hint')}</dd>
            {publicKey === null ? null : (
              <>
                <dt className="text-fg-default text-weight-medium">{t('signature.label')}</dt>
                <dd className="m-0">
                  {t('signature.hint')} {t('signature.pin')} {t('signature.install')}
                </dd>
              </>
            )}
            {compilerVersion === null ? null : (
              <>
                <dt className="text-fg-default text-weight-medium">{t('check.title')}</dt>
                <dd className="m-0">{checkable ? t('check.hint') : t('check.old')}</dd>
              </>
            )}
            {visibility === 'private' ? (
              <>
                <dt className="text-fg-default text-weight-medium">{t('tokenOption')}</dt>
                <dd className="m-0">{t('privateToken')}</dd>
              </>
            ) : null}
            <dt className="text-fg-default text-weight-medium">{t('progress')}</dt>
            <dd className="m-0">{t('runReport')}</dd>
          </dl>
        </details>
      </div>
    </Panel>
  )
}
