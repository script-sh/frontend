'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type FormEvent, type ReactNode, useState } from 'react'
import type { UserResponse } from '@/features/session'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { Button } from '@/shared/ui/button'
import { Field } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { postClaimUsername } from '../api/sign-in-methods'

const SECTION =
  'flex flex-col gap-4 rounded-large border border-border-default bg-default p-5 shadow-[var(--shadow-resting-medium)] sm:p-6'

export function UsernameSection({ user }: { user: UserResponse }): ReactNode {
  const t = useTranslations()
  const queryClient = useQueryClient()
  const [username, setUsername] = useState(user.username ?? '')
  const claim = useMutation({
    mutationFn: postClaimUsername,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.session }),
  })

  const error =
    claim.error === null
      ? null
      : ApiError.is(claim.error)
        ? claim.error
        : normalizeThrown(claim.error)
  const chosen = username.trim()

  const onSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    if (chosen.length > 0) claim.mutate(chosen)
  }

  return (
    <section className={SECTION}>
      <div className="flex flex-col gap-1">
        <h2 className="m-0 text-title-small">{t('account.username.section')}</h2>
        <p className="m-0 text-body-small text-fg-muted">
          {t('account.username.intro', { username: user.username ?? '' })}
        </p>
      </div>
      <form onSubmit={onSubmit} className="flex flex-col items-start gap-3">
        <div className="w-full max-w-xs">
          <Field
            label={t('account.username.label')}
            error={error === null ? undefined : translateKey(t, errorCopyKey(error, 'generic'))}
          >
            <Input
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              autoComplete="username"
              spellCheck={false}
              maxLength={50}
              monospace
            />
          </Field>
        </div>
        <Button
          type="submit"
          variant="primary"
          loading={claim.isPending}
          disabled={chosen.length === 0}
        >
          {t('account.username.save')}
        </Button>
      </form>
    </section>
  )
}
