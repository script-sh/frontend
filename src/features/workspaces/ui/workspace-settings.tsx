'use client'

import { useLocale, useTranslations } from 'next-intl'
import { type FormEvent, type ReactNode, useState } from 'react'
import { useSession } from '@/features/session'
import { consoleEnabled } from '@/shared/config/console'
import { routes } from '@/shared/config/routes'
import { useRouter, useSearchParams } from '@/shared/i18n/navigation'
import { translateKey } from '@/shared/i18n/translate-key'
import { formatRelative } from '@/shared/lib/format/date'
import type { ApiError } from '@/shared/lib/http/api-error'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { ConfirmDialog } from '@/shared/ui/confirm-dialog'
import { Field } from '@/shared/ui/field'
import { Flash } from '@/shared/ui/flash'
import { Input } from '@/shared/ui/input'
import { Link } from '@/shared/ui/link'
import { Select } from '@/shared/ui/select'
import { Skeleton } from '@/shared/ui/skeleton'
import { UnderlineNav, UnderlineNavItem } from '@/shared/ui/underline-nav'
import type {
  Member,
  Workspace,
  WorkspaceKind,
  WorkspaceOrganization,
  WorkspaceRole,
} from '../api/workspaces'
import { workspaceErrorKey } from '../model/error-message'
import { allows, grantableRoles, invitableRoles, outranks } from '../model/roles'
import { useWorkspaceAdmin, type WorkspaceAdmin } from '../model/use-workspace-admin'
import { useCurrentWorkspace } from '../model/use-workspaces'
import { MachineTokensSection } from './machine-tokens-section'
import { NotificationsSection } from './notifications-section'
import { OrganizationMembersSection } from './organization-members-section'
import { OrganizationUpgradeCard } from './organization-upgrade-card'
import {
  ActivitySection,
  NetworkRulesSection,
  PendingApprovalsSection,
  PolicySection,
} from './policy-sections'

const SECTION =
  'flex flex-col gap-4 rounded-large border border-border-default bg-default p-5 shadow-[var(--shadow-resting-medium)] sm:p-6'

function ButtonColumn({ label, children }: { label: string; children: ReactNode }): ReactNode {
  return (
    <div>
      <span aria-hidden="true" className="invisible mb-1.5 hidden text-body-medium sm:block">
        {label}
      </span>
      {children}
    </div>
  )
}

function useMessage(): (error: ApiError | null) => string | undefined {
  const root = useTranslations()
  return (error) => (error === null ? undefined : translateKey(root, workspaceErrorKey(error)))
}

function RenameSection({ workspace, admin }: { workspace: Workspace; admin: WorkspaceAdmin }) {
  const t = useTranslations('workspaces.settings')
  const message = useMessage()
  const [name, setName] = useState(workspace.name)
  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    if (name.trim() !== '' && name.trim() !== workspace.name) admin.rename(name.trim())
  }

  return (
    <section className={SECTION}>
      <h2 className="m-0 text-title-small">{t('renameSection')}</h2>
      <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="min-w-0 flex-1">
          <Field label={t('name')} error={message(admin.renameError)}>
            <Input value={name} maxLength={64} onChange={(event) => setName(event.target.value)} />
          </Field>
        </div>
        <ButtonColumn label={t('rename')}>
          <Button
            type="submit"
            size="large"
            loading={admin.renaming}
            disabled={name.trim() === '' || name.trim() === workspace.name}
          >
            {t('rename')}
          </Button>
        </ButtonColumn>
      </form>
    </section>
  )
}

function MemberRow({
  member,
  actorRole,
  self,
  lastOwner,
  admin,
  onLeft,
}: {
  member: Member
  actorRole: WorkspaceRole
  self: boolean
  lastOwner: boolean
  admin: WorkspaceAdmin
  onLeft(): void
}): ReactNode {
  const t = useTranslations('workspaces')
  const root = useTranslations()
  const locale = useLocale()
  const [confirming, setConfirming] = useState(false)
  const governs = !self && allows(actorRole, 'manage') && outranks(actorRole, member.role)
  const options = [...new Set([member.role, ...grantableRoles(actorRole)])].map((role) => ({
    value: role,
    label: t(`roles.${role}`),
  }))

  return (
    <li className="flex flex-wrap items-center gap-3 px-4 py-3">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex items-center gap-2">
          <span className="truncate text-body-medium text-weight-medium">
            {member.username ?? member.email ?? `#${member.user_id}`}
          </span>
          {self ? <Badge>{t('members.you')}</Badge> : null}
        </span>
        <span className="text-body-small text-fg-subtle">
          {member.email === null ? null : `${member.email} · `}
          {t('members.joined', { time: formatRelative(member.joined_at, locale) })}
        </span>
      </div>
      {governs ? (
        <div className="w-40">
          <Select
            aria-label={t('members.roleFor', { name: member.username ?? member.user_id })}
            value={member.role}
            options={options}
            onChange={(event) =>
              admin.changeRole(member.user_id, event.target.value as WorkspaceRole)
            }
          />
        </div>
      ) : (
        <Badge>{t(`roles.${member.role}`)}</Badge>
      )}
      {governs || (self && !lastOwner) ? (
        <Button size="small" variant="danger" onClick={() => setConfirming(true)}>
          {self ? t('members.leave') : t('members.remove')}
        </Button>
      ) : null}
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={
          self
            ? t('members.leaveTitle')
            : t('members.removeTitle', { name: member.username ?? member.user_id })
        }
        description={self ? t('members.leaveBody') : t('members.removeBody')}
        confirmLabel={self ? t('members.leave') : t('members.remove')}
        cancelLabel={root('common.cancel')}
        tone="danger"
        onConfirm={() => {
          setConfirming(false)
          admin.remove(member.user_id, self ? onLeft : undefined)
        }}
      />
    </li>
  )
}

function MembersSection({
  workspace,
  admin,
  selfId,
}: {
  workspace: Workspace
  admin: WorkspaceAdmin
  selfId: number | null
}): ReactNode {
  const t = useTranslations('workspaces.members')
  const message = useMessage()
  const router = useRouter()

  return (
    <section className={SECTION}>
      <div className="flex flex-col gap-1">
        <h2 className="m-0 text-title-small">{t('section')}</h2>
        <p className="m-0 text-body-small text-fg-muted">{t('intro')}</p>
      </div>
      {admin.memberError === null ? null : (
        <Flash tone="danger">{message(admin.memberError)}</Flash>
      )}
      {admin.membersError !== null ? (
        <Flash tone="danger">{message(admin.membersError)}</Flash>
      ) : admin.members === undefined ? (
        <Skeleton height={56} radius="medium" />
      ) : (
        <ul className="m-0 list-none divide-y divide-border-muted rounded-large border border-border-default p-0">
          {admin.members.map((member) => (
            <MemberRow
              key={member.user_id}
              member={member}
              actorRole={workspace.role}
              self={member.user_id === selfId}
              lastOwner={
                member.role === 'owner' &&
                admin.members?.filter((other) => other.role === 'owner').length === 1
              }
              admin={admin}
              onLeft={() => router.push(routes.home())}
            />
          ))}
        </ul>
      )}
    </section>
  )
}

function InvitationsSection({
  workspace,
  admin,
}: {
  workspace: Workspace
  admin: WorkspaceAdmin
}): ReactNode {
  const t = useTranslations('workspaces')
  const locale = useLocale()
  const message = useMessage()
  const roles = invitableRoles(workspace.role)
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<WorkspaceRole>(roles.at(-1) ?? 'viewer')
  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    if (email.trim() === '') return
    admin.invite(email.trim(), role, () => setEmail(''))
  }

  return (
    <section className={SECTION}>
      <div className="flex flex-col gap-1">
        <h2 className="m-0 text-title-small">{t('invitations.section')}</h2>
        <p className="m-0 text-body-small text-fg-muted">{t('invitations.intro')}</p>
      </div>
      <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="min-w-0 flex-1">
          <Field label={t('invitations.email')} error={message(admin.inviteError)}>
            <Input
              type="email"
              value={email}
              maxLength={70}
              autoComplete="off"
              onChange={(event) => setEmail(event.target.value)}
            />
          </Field>
        </div>
        <div className="w-40">
          <Field label={t('invitations.role')}>
            <Select
              size="large"
              value={role}
              options={roles.map((value) => ({ value, label: t(`roles.${value}`) }))}
              onChange={(event) => setRole(event.target.value as WorkspaceRole)}
            />
          </Field>
        </div>
        <ButtonColumn label={t('invitations.send')}>
          <Button
            type="submit"
            size="large"
            loading={admin.inviting}
            disabled={email.trim() === ''}
          >
            {t('invitations.send')}
          </Button>
        </ButtonColumn>
      </form>
      {admin.invitations === undefined || admin.invitations.length === 0 ? (
        <p className="m-0 text-body-small text-fg-subtle">{t('invitations.none')}</p>
      ) : (
        <ul className="m-0 list-none divide-y divide-border-muted rounded-large border border-border-default p-0">
          {admin.invitations.map((invitation) => (
            <li key={invitation.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate text-body-medium">{invitation.email}</span>
                <span className="text-body-small text-fg-subtle">
                  {t(`roles.${invitation.role}`)} ·{' '}
                  {t('invitations.expires', {
                    time: formatRelative(invitation.expires_at, locale),
                  })}
                </span>
              </div>
              <Button size="small" onClick={() => admin.revokeInvitation(invitation.id)}>
                {t('invitations.revoke')}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function DangerSection({ workspace, admin }: { workspace: Workspace; admin: WorkspaceAdmin }) {
  const t = useTranslations('workspaces.danger')
  const root = useTranslations()
  const message = useMessage()
  const [confirming, setConfirming] = useState(false)
  const [typed, setTyped] = useState('')

  return (
    <section className={`${SECTION} border-[var(--borderColor-danger-muted)]`}>
      <div className="flex flex-col gap-1">
        <h2 className="m-0 text-title-small">{t('section')}</h2>
        <p className="m-0 text-body-small text-fg-muted">{t('body')}</p>
      </div>
      <div>
        <Button variant="danger" onClick={() => setConfirming(true)}>
          {t('delete')}
        </Button>
      </div>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={t('confirmTitle', { name: workspace.name })}
        description={t('confirmBody')}
        confirmLabel={t('delete')}
        cancelLabel={root('common.cancel')}
        tone="danger"
        busy={admin.removing}
        confirmDisabled={typed !== workspace.name}
        error={message(admin.lifecycleError)}
        onConfirm={() => {
          setConfirming(false)
          admin.removeWorkspace()
        }}
      >
        <Field label={t('typeName', { name: workspace.name })}>
          <Input value={typed} autoComplete="off" onChange={(e) => setTyped(e.target.value)} />
        </Field>
      </ConfirmDialog>
    </section>
  )
}

function Removed({ name, admin }: { name: string; admin: WorkspaceAdmin }): ReactNode {
  const t = useTranslations('workspaces.danger')
  const message = useMessage()
  return (
    <Flash tone="warning">
      <div className="flex flex-col items-start gap-3">
        <span>{t('removed', { name })}</span>
        {admin.lifecycleError === null ? null : <span>{message(admin.lifecycleError)}</span>}
        <div className="flex gap-2">
          <Button onClick={admin.restore} loading={admin.restoring}>
            {t('restore')}
          </Button>
          <Link href={routes.home()}>{t('goHome')}</Link>
        </div>
      </div>
    </Flash>
  )
}

export function WorkspaceSettingsSkeleton(): ReactNode {
  return (
    <div className="mx-auto flex w-full max-w-[var(--container-lg)] flex-col gap-6 px-4 py-8 md:px-6 md:py-10">
      <Skeleton height={32} width={240} radius="medium" />
      <Skeleton height={160} radius="medium" />
    </div>
  )
}

export type AlertsTabContext = {
  workspaceId: string
  canEdit: boolean
}

export type AiTabContext = {
  workspaceId: string
  canEdit: boolean
  perPerson: boolean
  organization: WorkspaceOrganization | null
}

type WorkspaceTab = 'members' | 'machines' | 'policy' | 'alerts' | 'notifications' | 'ai'

const FOLDED_TABS: Record<string, WorkspaceTab> = {
  general: 'members',
  activity: 'notifications',
  operators: 'ai',
}

function requestedTab(requested: string | null): string | null {
  return requested === null ? null : (FOLDED_TABS[requested] ?? requested)
}

const PERSONAL_TABS: WorkspaceTab[] = ['ai', 'alerts']

function defaultTab(kind: WorkspaceKind): WorkspaceTab {
  return kind === 'personal' ? 'ai' : 'members'
}

export function workspaceTabs(role: WorkspaceRole, kind: WorkspaceKind): WorkspaceTab[] {
  if (kind === 'personal') return PERSONAL_TABS
  if (!allows(role, 'manage')) return ['members']
  return ['members', 'machines', 'policy', 'alerts', 'notifications', 'ai']
}

function Loaded({
  workspace,
  aiTab,
  alertsTab,
  tokenInstall,
}: {
  workspace: Workspace
  aiTab: (workspace: AiTabContext) => ReactNode
  alertsTab: (workspace: AlertsTabContext) => ReactNode
  tokenInstall: (secret: string) => ReactNode
}): ReactNode {
  const t = useTranslations('workspaces')
  const session = useSession()
  const isTeam = workspace.kind === 'team'
  const organization = workspace.organization
  const admin = useWorkspaceAdmin(workspace.id, allows(workspace.role, 'manage'), isTeam)
  const selfId = session.status === 'authenticated' ? (session.user?.id ?? null) : null
  const manages = allows(workspace.role, 'manage')
  const tabs = workspaceTabs(workspace.role, workspace.kind)
  const fallback = defaultTab(workspace.kind)
  const requested = requestedTab(useSearchParams().get('tab'))
  const selected = tabs.find((tab) => tab === requested) ?? fallback

  if (admin.removed) return <Removed name={workspace.name} admin={admin} />

  return (
    <>
      <header className="flex flex-col gap-1.5">
        <h1 className="m-0 flex items-center gap-3 text-title-page">
          {isTeam ? workspace.name : t('personal')}
          <Badge>{t(`roles.${workspace.role}`)}</Badge>
        </h1>
        <p className="m-0 text-body-medium text-fg-muted">
          {isTeam
            ? organization === null
              ? t('settings.subtitle', { count: workspace.member_count })
              : t('settings.subtitleInOrganization', {
                  count: workspace.member_count,
                  organization: organization.name,
                })
            : t('personalSubtitle')}
        </p>
      </header>
      {tabs.length < 2 ? null : (
        <UnderlineNav aria-label={t('tabs.label')}>
          {tabs.map((tab) => (
            <UnderlineNavItem
              key={tab}
              href={routes.workspace(workspace.id, { tab: tab === fallback ? undefined : tab })}
              selected={selected === tab}
            >
              {t(`tabs.${tab}`)}
            </UnderlineNavItem>
          ))}
        </UnderlineNav>
      )}
      {selected === 'members' ? (
        <>
          <div data-spotlight="members">
            <MembersSection workspace={workspace} admin={admin} selfId={selfId} />
          </div>
          {manages && organization === null ? (
            <div data-spotlight="invitations">
              <InvitationsSection workspace={workspace} admin={admin} />
            </div>
          ) : null}
          {manages && organization !== null ? (
            <div data-spotlight="invitations">
              <OrganizationMembersSection
                workspaceId={workspace.id}
                workspaceRole={workspace.role}
                organization={organization}
                teamMembers={admin.members}
              />
            </div>
          ) : null}
          {manages ? (
            <div data-spotlight="rename">
              <RenameSection key={workspace.name} workspace={workspace} admin={admin} />
            </div>
          ) : null}
          {allows(workspace.role, 'own') ? (
            <div data-spotlight="danger_zone">
              <DangerSection workspace={workspace} admin={admin} />
            </div>
          ) : null}
          {consoleEnabled && organization === null && allows(workspace.role, 'own') ? (
            <OrganizationUpgradeCard />
          ) : null}
        </>
      ) : null}
      {selected === 'machines' ? (
        <div data-spotlight="machine_tokens">
          <MachineTokensSection workspaceId={workspace.id} install={tokenInstall} />
        </div>
      ) : null}
      {selected === 'policy' ? (
        <>
          <div data-spotlight="pending_approvals">
            <PendingApprovalsSection workspaceId={workspace.id} />
          </div>
          <div data-spotlight="policy">
            <PolicySection workspaceId={workspace.id} />
          </div>
          <div data-spotlight="network_rules">
            <NetworkRulesSection workspaceId={workspace.id} />
          </div>
        </>
      ) : null}
      {selected === 'alerts' ? (
        <div data-spotlight="alerts">
          {alertsTab({ workspaceId: workspace.id, canEdit: manages })}
        </div>
      ) : null}
      {selected === 'notifications' ? (
        <>
          <div data-spotlight="notifications">
            <NotificationsSection workspaceId={workspace.id} />
          </div>
          <div data-spotlight="activity">
            <ActivitySection workspaceId={workspace.id} />
          </div>
        </>
      ) : null}
      {selected === 'ai'
        ? aiTab({
            workspaceId: workspace.id,
            canEdit: manages,
            perPerson: workspace.kind !== 'personal',
            organization,
          })
        : null}
    </>
  )
}

export function WorkspaceSettings({
  workspaceId,
  aiTab,
  alertsTab,
  tokenInstall,
}: {
  workspaceId: string
  aiTab: (workspace: AiTabContext) => ReactNode
  alertsTab: (workspace: AlertsTabContext) => ReactNode
  tokenInstall: (secret: string) => ReactNode
}): ReactNode {
  const t = useTranslations('workspaces')
  const { workspaces } = useCurrentWorkspace()
  const [seen, setSeen] = useState<Workspace | null>(null)
  const found = workspaces?.find((workspace) => workspace.id === workspaceId)
  if (found !== undefined && found !== seen) setSeen(found)
  const workspace = found ?? seen

  return (
    <div className="mx-auto flex w-full max-w-[var(--container-lg)] flex-col gap-6 px-4 py-8 md:px-6 md:py-10">
      {workspace !== null ? (
        <Loaded
          workspace={workspace}
          aiTab={aiTab}
          alertsTab={alertsTab}
          tokenInstall={tokenInstall}
        />
      ) : workspaces === undefined ? (
        <Skeleton height={160} radius="medium" />
      ) : (
        <Flash tone="danger">
          <div className="flex flex-col items-start gap-3">
            <span>{t('settings.notMember')}</span>
            <Link href={routes.home()}>{t('danger.goHome')}</Link>
          </div>
        </Flash>
      )}
    </div>
  )
}
