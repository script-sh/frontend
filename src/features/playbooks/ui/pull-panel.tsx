'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { routes } from '@/shared/config/routes'
import { cn } from '@/shared/lib/cn'
import { CopyBlock } from '@/shared/ui/copy-block'
import { CopyButton } from '@/shared/ui/copy-button'
import { IconAlert, IconTerminal } from '@/shared/ui/icon'
import { Link } from '@/shared/ui/link'
import { Panel, PanelHeader, useEmbedded } from '@/shared/ui/panel'
import { Segmented } from '@/shared/ui/segmented'
import type { VisibilityValue } from '../api/types'
import {
  type CurlAccess,
  curlCommand,
  needsRoot,
  type PullTarget,
  runCommand,
} from '../model/pull-url'
import { versionScriptQueryOptions } from '../model/queries'

const ALPINE_PRECONDITION = 'apk add bash curl'
const DRIFT_CHECK_COMPILER = 6

export type PullPanelProps = {
  playbookId: string
  versionId: string
  playbookShortId?: string | undefined
  versionShortId?: string | undefined
  offerLatest: boolean
  pullable: boolean
  revokedAt: string | null
  visibility: VisibilityValue
  latestLinkEnabled: boolean
  targets: readonly string[]
  requiredVariables: readonly string[]
  modules: readonly string[]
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

function InlineCode({ children }: { children: ReactNode }): ReactNode {
  return (
    <code className="rounded-small bg-neutral-muted px-1.5 py-0.5 font-mono text-fg-default">
      {children}
    </code>
  )
}

function Prerequisites({
  targets,
  requiredVariables,
}: {
  targets: readonly string[]
  requiredVariables: readonly string[]
}): ReactNode {
  const t = useTranslations('playbooks.delivery.before')
  const copy = useTranslations('common.copy')
  const alpine = targets.includes('alpine')
  if (!alpine && requiredVariables.length === 0) return null
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-body-small text-fg-default text-weight-medium">{t('title')}</span>
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {alpine ? (
          <Prerequisite>
            {t('alpine')}
            <InlineCode>{ALPINE_PRECONDITION}</InlineCode>
            <CopyButton value={ALPINE_PRECONDITION} label={copy('command')} feedbackSide="end" />
          </Prerequisite>
        ) : null}
        {requiredVariables.length === 0 ? null : (
          <Prerequisite>
            {t('variables')}
            {requiredVariables.map((name) => (
              <InlineCode key={name}>{name}</InlineCode>
            ))}
          </Prerequisite>
        )}
      </ul>
    </div>
  )
}

export type RunCommandProps = {
  target: PullTarget
  access: CurlAccess
  checkable: boolean
  targets: readonly string[]
  requiredVariables: readonly string[]
  modules: readonly string[]
}

export function RunCommand({
  target,
  access,
  checkable,
  targets,
  requiredVariables,
  modules,
}: RunCommandProps): ReactNode {
  const t = useTranslations('playbooks.delivery')
  const copy = useTranslations('common.copy')
  const [checkChosen, setCheck] = useState(false)
  const [sudoChosen, setSudo] = useState(true)
  const root = needsRoot(modules)
  const check = checkable && checkChosen
  const sudo = root && sudoChosen
  const command = runCommand(target, { check, sudo })
  const curl = curlCommand(target, access, { sudo, variables: requiredVariables })

  return (
    <div className="flex flex-col gap-4">
      <p className="m-0 text-body-small text-fg-muted">
        {t.rich('cli.install', {
          link: (chunks) => <Link href={routes.connect()}>{chunks}</Link>,
        })}
      </p>

      <Prerequisites targets={targets} requiredVariables={requiredVariables} />

      <CopyBlock value={command} label={copy('command')} layout="scroll" />

      {checkable || root ? (
        <fieldset className="m-0 flex flex-wrap items-center gap-2 border-0 p-0">
          <legend className="sr-only">{t('options')}</legend>
          {checkable ? (
            <Switch checked={checkChosen} onChange={setCheck} label={t('flags.check')} />
          ) : null}
          {root ? <Switch checked={sudoChosen} onChange={setSudo} label={t('flags.sudo')} /> : null}
        </fieldset>
      ) : null}

      {check ? <p className="m-0 text-body-small text-fg-muted">{t('check.short')}</p> : null}
      {target.kind === 'latest' && !access.latestLinkEnabled ? (
        <p className="m-0 text-body-small text-fg-muted">{t('form.latestLogin')}</p>
      ) : null}

      {curl === null ? null : (
        <details className="text-body-small text-fg-muted">
          <summary className="cursor-pointer select-none text-fg-accent hover:underline">
            {t('curl.title')}
          </summary>
          <div className="mt-3 flex flex-col gap-2">
            <p className="m-0">{t('curl.caveat')}</p>
            <CopyBlock value={curl} label={copy('command')} layout="scroll" />
          </div>
        </details>
      )}
    </div>
  )
}

export function PullPanel({
  playbookId,
  versionId,
  playbookShortId,
  versionShortId,
  offerLatest,
  pullable,
  revokedAt,
  visibility,
  latestLinkEnabled,
  targets,
  requiredVariables,
  modules,
}: PullPanelProps): ReactNode {
  const t = useTranslations('playbooks.delivery')
  const [kind, setKind] = useState<PullTarget['kind']>('pinned')
  const script = useQuery({ ...versionScriptQueryOptions(versionId), enabled: pullable })
  const compilerVersion = script.data?.compiler_version ?? null
  const embedded = useEmbedded()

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

  const target: PullTarget =
    offerLatest && kind === 'latest'
      ? { kind: 'latest', playbookId, shortId: playbookShortId }
      : { kind: 'pinned', versionId, shortId: versionShortId }

  return (
    <Panel as="div" className="overflow-hidden">
      <div className="flex flex-col gap-4 px-5 py-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {embedded ? (
            <span />
          ) : (
            <h2 className="m-0 inline-flex items-center gap-2 text-title-small">
              <span className="text-fg-accent">
                <IconTerminal />
              </span>
              {t('title')}
            </h2>
          )}
          {offerLatest ? (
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
        <RunCommand
          target={target}
          access={{ visibility, latestLinkEnabled }}
          checkable={compilerVersion !== null && compilerVersion >= DRIFT_CHECK_COMPILER}
          targets={targets}
          requiredVariables={requiredVariables}
          modules={modules}
        />
      </div>
    </Panel>
  )
}
