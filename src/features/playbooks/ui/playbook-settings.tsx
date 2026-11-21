'use client'

import { useTranslations } from 'next-intl'
import { type KeyboardEvent, type ReactNode, useState } from 'react'
import { allows, useWorkspaceRole } from '@/features/workspaces'
import { routes } from '@/shared/config/routes'
import { notFound } from '@/shared/i18n/navigation'
import { translateKey } from '@/shared/i18n/translate-key'
import { Button } from '@/shared/ui/button'
import { Field } from '@/shared/ui/field'
import { Flash } from '@/shared/ui/flash'
import { Input } from '@/shared/ui/input'
import { Link } from '@/shared/ui/link'
import { SectionGroup, SectionLayout } from '@/shared/ui/section-nav'
import { Skeleton } from '@/shared/ui/skeleton'
import type { FieldMessage } from '../model/editor-errors'
import { usePlaybookSettings } from '../model/use-playbook-settings'
import { AccessSection } from './access-section'
import { DangerZone } from './danger-zone'
import { IpRulesSection } from './ip-rules-section'
import { ListingSection } from './listing-section'
import { MoveSection } from './move-section'
import { TagsSection } from './tags-section'

const COLUMN = 'flex max-w-[var(--container-md)] flex-col gap-6'

export function PlaybookSettingsSkeleton(): ReactNode {
  return (
    <div className={COLUMN}>
      <Skeleton height={96} radius="medium" />
      <Skeleton height={120} radius="medium" />
    </div>
  )
}

function RenameSection({
  loadedTitle,
  renaming,
  error,
  onRename,
}: {
  loadedTitle: string
  renaming: boolean
  error: string | undefined
  onRename(title: string): void
}): ReactNode {
  const t = useTranslations('playbooks')
  const [draftTitle, setDraftTitle] = useState(loadedTitle)
  const renamed = draftTitle.trim() !== loadedTitle

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'Escape') setDraftTitle(loadedTitle)
  }

  return (
    <section className="flex flex-col gap-4 rounded-large border border-border-default bg-default p-5 shadow-[var(--shadow-resting-medium)] sm:p-6">
      <h2 className="m-0 text-title-small">{t('settings.renameSection')}</h2>
      <Field label={t('fields.title')} description={t('settings.renameIsSeparate')} error={error}>
        <Input
          value={draftTitle}
          autoComplete="off"
          invalid={error !== undefined}
          onChange={(event) => setDraftTitle(event.target.value)}
          onKeyDown={onKeyDown}
        />
      </Field>
      {renamed ? (
        <div>
          <Button loading={renaming} onClick={() => onRename(draftTitle.trim())}>
            {t('settings.rename')}
          </Button>
        </div>
      ) : null}
    </section>
  )
}

export function PlaybookSettings({ playbookId }: { playbookId: string }): ReactNode {
  const root = useTranslations()
  const view = usePlaybookSettings(playbookId)
  const role = useWorkspaceRole(view.workspaceId)
  const manages = allows(role, 'manage')

  if (view.pending) return <PlaybookSettingsSkeleton />

  if (view.error !== null) {
    if (view.error.status === 404) notFound()
    return (
      <Flash tone="danger">
        <div className="flex flex-col items-start gap-3">
          <span>
            {translateKey(
              root,
              view.error.status === 403 ? 'playbooks.errors.notYours' : 'errors.unknown',
            )}
          </span>
          <div className="flex gap-2">
            {view.error.status === 403 ? null : (
              <Button onClick={view.retry}>{root('errors.tryAgain')}</Button>
            )}
            <Link href={routes.home()}>{root('errors.goHome')}</Link>
          </div>
        </div>
      </Flash>
    )
  }

  const groups = [
    { id: 'general', title: root('playbooks.settings.groups.general') },
    ...(manages
      ? [
          { id: 'access', title: root('playbooks.settings.groups.access') },
          { id: 'danger', title: root('playbooks.settings.groups.danger') },
        ]
      : []),
  ]

  return (
    <SectionLayout label={root('playbooks.settings.groups.label')} sections={groups}>
      <SectionGroup id="general" title={groups[0]?.title ?? ''}>
        <div data-spotlight="rename">
          <RenameSection
            loadedTitle={view.title}
            renaming={view.renaming}
            error={messageOf(root, view.renameError)}
            onRename={view.rename}
          />
        </div>
        <div data-spotlight="tags">
          <TagsSection key={view.tags.join(',')} playbookId={playbookId} savedTags={view.tags} />
        </div>
      </SectionGroup>
      {manages ? (
        <SectionGroup id="access" title={root('playbooks.settings.groups.access')}>
          <div data-spotlight="access">
            <AccessSection
              visibility={view.visibility}
              latestLinkEnabled={view.latestLinkEnabled}
              saving={view.savingAccess}
              error={messageOf(root, view.accessError)}
              onVisibilityChange={(visibility) => view.setAccess({ visibility })}
              onLatestLinkChange={(enabled) => view.setAccess({ latest_link_enabled: enabled })}
            />
          </div>
          <div data-spotlight="listing">
            <ListingSection playbookId={playbookId} visibility={view.visibility} />
          </div>
          <div data-spotlight="ip_rules">
            <IpRulesSection playbookId={playbookId} visibility={view.visibility} />
          </div>
        </SectionGroup>
      ) : null}
      {manages ? (
        <SectionGroup id="danger" title={root('playbooks.settings.groups.danger')}>
          {view.workspaceId === undefined ? null : (
            <div data-spotlight="move">
              <MoveSection playbookId={playbookId} workspaceId={view.workspaceId} />
            </div>
          )}
          <div data-spotlight="danger_zone">
            <DangerZone
              title={view.title}
              deleting={view.deleting}
              error={messageOf(root, view.deleteError)}
              onDelete={view.remove}
            />
          </div>
        </SectionGroup>
      ) : null}
    </SectionLayout>
  )
}

function messageOf(
  t: ReturnType<typeof useTranslations>,
  message: FieldMessage | null,
): string | undefined {
  if (message === null) return undefined
  if (message.messageKey !== null) return translateKey(t, message.messageKey)
  return message.message ?? undefined
}
