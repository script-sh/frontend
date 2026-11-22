'use client'

import { useLocale, useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { PROVIDER_NAME, ProviderIcon, ResendVerification } from '@/features/auth'
import type { UserResponse } from '@/features/session'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { formatRelative } from '@/shared/lib/format/date'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Flash } from '@/shared/ui/flash'
import { IconLock } from '@/shared/ui/icon'
import { Skeleton } from '@/shared/ui/skeleton'
import { useSignInMethods } from '../model/use-sign-in-methods'
import { ProofDialog } from './proof-dialog'

const SECTION =
  'flex flex-col gap-4 rounded-large border border-border-default bg-default p-5 shadow-[var(--shadow-resting-medium)] sm:p-6'

const ROW =
  'flex flex-wrap items-center gap-3 border-border-muted border-t pt-4 first:border-t-0 first:pt-0'

export function SignInMethodsSection({ user }: { user: UserResponse }): ReactNode {
  const t = useTranslations()
  const locale = useLocale()
  const view = useSignInMethods(user)

  return (
    <section className={SECTION}>
      <div className="flex flex-col gap-1">
        <h2 className="m-0 text-title-small">{t('account.signIn.section')}</h2>
        <p className="m-0 text-body-small text-fg-muted">{t('account.signIn.intro')}</p>
      </div>

      {view.actionError === null ? null : view.actionError.code === 'email_unverified' ? (
        <Flash tone="danger">
          <div className="flex flex-col items-start gap-3">
            <span>{t('account.signIn.unverified')}</span>
            <ResendVerification />
          </div>
        </Flash>
      ) : (
        <Flash tone="danger">{translateKey(t, errorCopyKey(view.actionError, 'oauth'))}</Flash>
      )}

      <ul className="m-0 flex list-none flex-col gap-4 p-0">
        <li className={ROW}>
          <IconLock />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="text-body-medium text-weight-medium">
              {t('account.signIn.password')}
            </span>
            <span className="text-body-small text-fg-muted">
              {user.has_password
                ? t('account.signIn.passwordSet')
                : view.passwordLinkSent
                  ? t('account.signIn.passwordLinkSent', { email: user.email })
                  : t('account.signIn.noPassword')}
            </span>
          </div>
          {user.has_password || view.passwordLinkSent ? null : (
            <Button
              size="small"
              loading={view.sendingPasswordLink}
              onClick={() => view.sendPasswordLink(user.email)}
            >
              {t('account.signIn.sendPasswordLink')}
            </Button>
          )}
        </li>

        {view.providers.map((provider) => {
          const identity = view.identities?.find((linked) => linked.provider === provider)
          return (
            <li key={provider} className={ROW}>
              <ProviderIcon provider={provider} />
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="flex items-center gap-2 text-body-medium text-weight-medium">
                  {PROVIDER_NAME[provider]}
                  {identity === undefined ? null : (
                    <Badge tone="success">{t('account.signIn.connected')}</Badge>
                  )}
                </span>
                {view.identities === undefined && view.loadError === null ? (
                  <Skeleton className="h-4 w-40 rounded-medium" />
                ) : (
                  <span className="text-body-small text-fg-muted">
                    {identity === undefined
                      ? t('account.signIn.notConnected', { provider: PROVIDER_NAME[provider] })
                      : t('account.signIn.connectedAs', {
                          login: identity.login ?? PROVIDER_NAME[provider],
                          when: formatRelative(identity.created_at, locale),
                        })}
                  </span>
                )}
              </div>
              {view.identities === undefined ? null : identity === undefined ? (
                <Button size="small" onClick={() => view.connect(provider)}>
                  {t('account.signIn.connect')}
                </Button>
              ) : (
                <Button size="small" onClick={() => view.disconnect(provider)}>
                  {t('account.signIn.disconnect')}
                </Button>
              )}
            </li>
          )
        })}
      </ul>

      {view.loadError === null ? null : (
        <Flash tone="danger">{t('account.signIn.loadFailed')}</Flash>
      )}
      <ProofDialog gate={view.gate} user={user} />
    </section>
  )
}
