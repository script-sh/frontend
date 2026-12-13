'use client'

import { useTranslations } from 'next-intl'
import { type FormEvent, type ReactNode, useState } from 'react'
import { intentChoices, offerConnect } from '@/features/onboarding'
import { type OnboardingIntent, useSession, useStoreOnboardingIntent } from '@/features/session'
import { useCreateTeam, useOpenConsole, workspaceErrorKey } from '@/features/workspaces'
import { consoleEnabled, consolePaths } from '@/shared/config/console'
import { routes } from '@/shared/config/routes'
import { useRouter } from '@/shared/i18n/navigation'
import { translateKey } from '@/shared/i18n/translate-key'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import { Field } from '@/shared/ui/field'
import { Flash } from '@/shared/ui/flash'
import { IconBuilding, IconGroup, IconPerson } from '@/shared/ui/icon'
import { Input } from '@/shared/ui/input'

const CHOICE_ICONS = {
  solo: <IconPerson size={24} />,
  team: <IconGroup size={24} />,
  company: <IconBuilding size={24} />,
} as const satisfies Record<OnboardingIntent, ReactNode>

function Frame({ children }: { children: ReactNode }): ReactNode {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-default px-6 py-10">
      <div className="flex w-full max-w-3xl flex-col gap-8">{children}</div>
    </div>
  )
}

function ChoiceCard({
  intent,
  disabled,
  onPick,
}: {
  intent: OnboardingIntent
  disabled: boolean
  onPick(): void
}): ReactNode {
  const t = useTranslations('onboarding.welcome.choices')
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onPick}
      className={cn(
        'flex h-full flex-col items-start gap-4 rounded-large border border-border-default bg-default p-5 text-left',
        'transition-colors duration-[var(--duration-fast)] hover:border-[var(--borderColor-accent-emphasis)] hover:bg-hover',
        'focus-visible:outline-2 disabled:opacity-60',
      )}
    >
      <span
        aria-hidden="true"
        className="grid size-11 place-items-center rounded-large border border-[var(--borderColor-accent-muted)] bg-accent-muted text-fg-accent"
      >
        {CHOICE_ICONS[intent]}
      </span>
      <span className="flex flex-col gap-1">
        <span className="text-body-large text-weight-semibold">{t(`${intent}.title`)}</span>
        <span className="text-body-small text-fg-muted">{t(`${intent}.line`)}</span>
      </span>
    </button>
  )
}

function TeamStep({
  onBack,
  onCreated,
}: {
  onBack(): void
  onCreated(id: string): void
}): ReactNode {
  const t = useTranslations('onboarding.welcome.team')
  const root = useTranslations()
  const [name, setName] = useState('')
  const team = useCreateTeam((created) => onCreated(created.id))
  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    if (name.trim() !== '' && !team.pending) team.create(name.trim())
  }
  return (
    <form onSubmit={submit} className="mx-auto flex w-full max-w-md flex-col gap-5">
      <h1 className="m-0 text-title-page">{t('title')}</h1>
      <Field label={t('name')}>
        <Input
          autoFocus
          value={name}
          maxLength={64}
          autoComplete="off"
          placeholder={t('placeholder')}
          onChange={(event) => setName(event.target.value)}
        />
      </Field>
      {team.error === null ? null : (
        <Flash tone="danger">{translateKey(root, workspaceErrorKey(team.error))}</Flash>
      )}
      <div className="flex items-center gap-2">
        <Button
          type="submit"
          variant="primary"
          loading={team.pending}
          disabled={name.trim() === ''}
        >
          {t('create')}
        </Button>
        <Button onClick={onBack}>{t('back')}</Button>
      </div>
    </form>
  )
}

export function Welcome(): ReactNode {
  const t = useTranslations('onboarding.welcome')
  const root = useTranslations()
  const router = useRouter()
  const session = useSession()
  const store = useStoreOnboardingIntent()
  const handoff = useOpenConsole()
  const [step, setStep] = useState<'choose' | 'team'>('choose')
  const [busy, setBusy] = useState(false)
  const userId = session.user?.id ?? null

  const toConnect = (): void => {
    if (userId !== null) offerConnect(userId)
    router.replace(routes.connect())
  }

  const pick = async (intent: OnboardingIntent): Promise<void> => {
    setBusy(true)
    await store(intent)
    setBusy(false)
    if (intent === 'solo') toConnect()
    else if (intent === 'team') setStep('team')
    else handoff.open({ organizationId: null, next: consolePaths.newOrganization })
  }

  if (step === 'team') {
    return (
      <Frame>
        <TeamStep
          onBack={() => setStep('choose')}
          onCreated={(id) => router.replace(routes.workspace(id))}
        />
      </Frame>
    )
  }

  return (
    <Frame>
      <h1 className="m-0 text-center text-title-page">{t('title')}</h1>
      <ul
        className={cn(
          'm-0 grid list-none gap-4 p-0',
          consoleEnabled ? 'grid-cols-3' : 'grid-cols-2',
        )}
      >
        {intentChoices(consoleEnabled).map((intent) => (
          <li key={intent}>
            <ChoiceCard
              intent={intent}
              disabled={busy || handoff.pending}
              onPick={() => void pick(intent)}
            />
          </li>
        ))}
      </ul>
      {handoff.error === null ? null : (
        <Flash tone="danger">{translateKey(root, workspaceErrorKey(handoff.error))}</Flash>
      )}
      <div className="flex flex-col items-center gap-2">
        <p className="m-0 text-body-small text-fg-subtle">{t('changeLater')}</p>
        <Button
          variant="invisible"
          disabled={busy || handoff.pending}
          onClick={() => void pick('solo')}
        >
          {t('skip')}
        </Button>
      </div>
    </Frame>
  )
}
