'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useLocale, useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { routes } from '@/shared/config/routes'
import { useRouter } from '@/shared/i18n/navigation'
import { translateKey } from '@/shared/i18n/translate-key'
import { formatRelative } from '@/shared/lib/format/date'
import type { ApiError } from '@/shared/lib/http/api-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { Button } from '@/shared/ui/button'
import { Flash } from '@/shared/ui/flash'
import { Link } from '@/shared/ui/link'
import { Skeleton } from '@/shared/ui/skeleton'
import {
  type OrganizationInvitationResult,
  postOrganizationInvitationAccept,
  postOrganizationInvitationInspect,
  type Workspace,
} from '../api/workspaces'
import { workspaceErrorKey } from '../model/error-message'
import { type InvitationLanding, invitationLanding } from '../model/organization-invitation-result'
import { asApiError } from '../model/use-workspace-admin'
import { useCurrentWorkspace } from '../model/use-workspaces'

type Joined = { result: OrganizationInvitationResult; landing: InvitationLanding }

const SECTION =
  'flex flex-col gap-4 rounded-large border border-border-default bg-default p-5 shadow-[var(--shadow-resting-medium)] sm:p-6'

export function OrganizationInvitationAccept({ token }: { token: string }): ReactNode {
  const t = useTranslations('workspaces.organizationInvite')
  const roles = useTranslations('workspaces.organizationInvite.roles')
  const root = useTranslations()
  const locale = useLocale()
  const router = useRouter()
  const queryClient = useQueryClient()
  const { select } = useCurrentWorkspace()
  const [joined, setJoined] = useState<Joined | null>(null)
  const preview = useQuery({
    queryKey: queryKeys.organizationInvitation(token),
    queryFn: () => postOrganizationInvitationInspect(token),
    retry: false,
    enabled: token !== '',
  })
  const accept = useMutation({
    mutationFn: () => postOrganizationInvitationAccept(token),
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.workspaces })
      void queryClient.invalidateQueries({ queryKey: ['playbooks'] })
      const workspaces = queryClient.getQueryData<{ items: Workspace[] }>(queryKeys.workspaces)
      const landing = invitationLanding(result, workspaces?.items ?? [])
      if (landing.kind === 'team') {
        select(landing.workspaceId)
        router.push(routes.workspace(landing.workspaceId))
        return
      }
      setJoined({ result, landing })
    },
  })
  const acceptError = asApiError(accept.error)
  const loadError: ApiError | null = token === '' ? null : asApiError(preview.error)

  const body = (): ReactNode => {
    if (token === '' || loadError !== null) {
      return (
        <Flash tone="danger">
          <div className="flex flex-col items-start gap-3">
            <span>
              {loadError === null ? t('missing') : translateKey(root, workspaceErrorKey(loadError))}
            </span>
            <Link href={routes.home()}>{root('errors.goHome')}</Link>
          </div>
        </Flash>
      )
    }
    if (joined !== null) {
      const { landing, result } = joined
      return (
        <section className={SECTION}>
          <p className="m-0 text-body-large">{t('joined', { name: result.organization.name })}</p>
          <p className="m-0 text-body-small text-fg-muted">{t('askAdmin')}</p>
          <div>
            {landing.kind === 'organization-team' ? (
              <Button
                variant="primary"
                onClick={() => {
                  select(landing.workspaceId)
                  router.push(routes.home())
                }}
              >
                {t('openTeam')}
              </Button>
            ) : (
              <Link href={routes.home()}>{root('errors.goHome')}</Link>
            )}
          </div>
        </section>
      )
    }
    if (preview.data === undefined) return <Skeleton height={140} radius="medium" />
    const invitation = preview.data
    return (
      <section className={SECTION}>
        <p className="m-0 text-body-large">
          {t('summary', {
            inviter: invitation.invited_by ?? t('someone'),
            organization: invitation.organization_name,
            role: roles(invitation.role),
          })}
        </p>
        {invitation.team_name === null ? null : (
          <p className="m-0 text-body-medium">{t('team', { team: invitation.team_name })}</p>
        )}
        <p className="m-0 text-body-small text-fg-muted">
          {t('details', {
            email: invitation.email,
            time: formatRelative(invitation.expires_at, locale),
          })}
        </p>
        {acceptError === null ? null : (
          <Flash tone="danger">
            {acceptError.code === 'invitation_mismatch'
              ? t('mismatch', { email: invitation.email })
              : translateKey(root, workspaceErrorKey(acceptError))}
          </Flash>
        )}
        <div className="flex gap-2">
          <Button variant="primary" loading={accept.isPending} onClick={() => accept.mutate()}>
            {t('accept')}
          </Button>
          <Link href={routes.home()}>{t('decline')}</Link>
        </div>
      </section>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-[var(--container-md)] flex-col gap-6 px-4 py-8 md:px-6 md:py-10">
      <header className="flex flex-col gap-1.5">
        <h1 className="m-0 text-title-page">{t('title')}</h1>
      </header>
      {body()}
    </div>
  )
}
