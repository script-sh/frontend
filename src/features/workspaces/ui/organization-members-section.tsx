'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { translateKey } from '@/shared/i18n/translate-key'
import { Avatar } from '@/shared/ui/avatar'
import { Button } from '@/shared/ui/button'
import { Field } from '@/shared/ui/field'
import { Flash } from '@/shared/ui/flash'
import { IconSearch } from '@/shared/ui/icon'
import { Input } from '@/shared/ui/input'
import { Select } from '@/shared/ui/select'
import { Skeleton } from '@/shared/ui/skeleton'
import type { Member, WorkspaceOrganization, WorkspaceRole } from '../api/workspaces'
import { workspaceErrorKey } from '../model/error-message'
import { memberLabel, pickableMembers } from '../model/org-member-picker'
import { invitableRoles } from '../model/roles'
import { useAddTeamMember, useOrganizationMembers } from '../model/use-organization-members'

export function OrganizationMembersSection({
  workspaceId,
  workspaceRole,
  organization,
  teamMembers,
}: {
  workspaceId: string
  workspaceRole: WorkspaceRole
  organization: WorkspaceOrganization
  teamMembers: Member[] | undefined
}): ReactNode {
  const t = useTranslations('workspaces')
  const root = useTranslations()
  const organizationMembers = useOrganizationMembers(organization.id)
  const team = useAddTeamMember(workspaceId)
  const roles = invitableRoles(workspaceRole)
  const [role, setRole] = useState<WorkspaceRole>(
    roles.includes('editor') ? 'editor' : (roles.at(-1) ?? 'viewer'),
  )
  const [query, setQuery] = useState('')
  const candidates =
    organizationMembers.members === undefined || teamMembers === undefined
      ? undefined
      : pickableMembers(organizationMembers.members, teamMembers, query)
  const failure = organizationMembers.error ?? team.error

  return (
    <section className="flex flex-col gap-4 rounded-large border border-border-default bg-default p-5 shadow-[var(--shadow-resting-medium)] sm:p-6">
      <div className="flex flex-col gap-1">
        <h2 className="m-0 text-title-small">
          {t('orgMembers.section', { name: organization.name })}
        </h2>
        <p className="m-0 text-body-small text-fg-muted">{t('orgMembers.intro')}</p>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1">
          <Field label={t('orgMembers.search')}>
            <Input
              value={query}
              maxLength={70}
              autoComplete="off"
              leadingVisual={<IconSearch size={16} />}
              onChange={(event) => setQuery(event.target.value)}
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
      </div>
      {failure === null ? null : (
        <Flash tone="danger">{translateKey(root, workspaceErrorKey(failure))}</Flash>
      )}
      {candidates === undefined ? (
        organizationMembers.error === null ? (
          <Skeleton height={56} radius="medium" />
        ) : null
      ) : candidates.length === 0 ? (
        <p className="m-0 text-body-small text-fg-subtle">
          {query.trim() === '' ? t('orgMembers.none') : t('orgMembers.noMatch')}
        </p>
      ) : (
        <ul className="m-0 max-h-72 list-none divide-y divide-border-muted overflow-y-auto rounded-large border border-border-default p-0">
          {candidates.map((member) => (
            <li key={member.user_id} className="flex items-center gap-3 px-4 py-2.5">
              <Avatar seed={memberLabel(member)} size={32} />
              <span className="min-w-0 flex-1 truncate text-body-medium">
                {memberLabel(member)}
              </span>
              <Button
                size="small"
                loading={team.addingId === member.user_id}
                onClick={() => team.add(member.user_id, role)}
              >
                {t('orgMembers.add')}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
