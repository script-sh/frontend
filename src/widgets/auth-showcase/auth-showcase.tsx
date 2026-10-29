import { getTranslations } from 'next-intl/server'
import type { ReactNode } from 'react'
import { IconCircleCheck, IconShieldCheck, IconZap } from '@/shared/ui/icon'

const RUN = [
  { kind: 'prompt', text: 'curl -fsSL https://script.sh/pull/9f3c2e7a | bash' },
  { kind: 'muted', text: '# script.sh — playbook version 4 · target: ubuntu' },
  { kind: 'ok', text: 'nginx installed' },
  { kind: 'ok', text: '/var/www/app ready (0755)' },
  { kind: 'ok', text: 'systemctl enable nginx' },
  { kind: 'done', text: 'Done in 8.4s — run it again, nothing changes.' },
] as const

function Line({ kind, text }: { kind: (typeof RUN)[number]['kind']; text: string }): ReactNode {
  if (kind === 'prompt') {
    return (
      <div className="flex gap-2">
        <span style={{ color: 'var(--terminal-promptColor)' }}>$</span>
        <span>{text}</span>
      </div>
    )
  }
  if (kind === 'muted') {
    return <div style={{ color: 'var(--terminal-mutedColor)' }}>{text}</div>
  }
  if (kind === 'ok') {
    return (
      <div className="flex gap-2">
        <span style={{ color: 'var(--terminal-promptColor)' }}>✓</span>
        <span>{text}</span>
      </div>
    )
  }
  return (
    <div className="flex items-center gap-2 pt-1" style={{ color: 'var(--terminal-mutedColor)' }}>
      <span>{text}</span>
      <span
        className="inline-block h-4 w-2 animate-pulse"
        style={{ backgroundColor: 'var(--terminal-promptColor)' }}
      />
    </div>
  )
}

export async function AuthShowcase(): Promise<ReactNode> {
  const t = await getTranslations('auth.showcase')
  const points = [
    { icon: <IconZap />, text: t('pointOne') },
    { icon: <IconShieldCheck />, text: t('pointTwo') },
    { icon: <IconCircleCheck />, text: t('pointThree') },
  ]

  return (
    <aside className="relative hidden overflow-hidden border-border-muted border-l lg:flex lg:flex-col lg:justify-center">
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(70% 60% at 80% 10%, color-mix(in oklab, var(--brand-violet) 28%, transparent), transparent 70%), radial-gradient(60% 50% at 10% 90%, color-mix(in oklab, var(--brand-teal) 18%, transparent), transparent 70%)',
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            'linear-gradient(var(--borderColor-muted) 1px, transparent 1px), linear-gradient(90deg, var(--borderColor-muted) 1px, transparent 1px)',
          backgroundSize: '44px 44px',
          maskImage: 'radial-gradient(80% 70% at 50% 40%, var(--fgColor-default), transparent)',
        }}
      />
      <div className="relative mx-auto flex w-full max-w-xl flex-col gap-10 px-12 py-16">
        <div className="flex flex-col gap-4">
          <p className="m-0 font-mono text-body-small text-fg-accent uppercase tracking-[0.2em]">
            {t('eyebrow')}
          </p>
          <h2 className="m-0 text-title-large text-fg-default">
            {t('headlineStart')} <span className="text-gradient">{t('headlineAccent')}</span>
          </h2>
          <p className="m-0 max-w-md text-body-large text-fg-muted">{t('lead')}</p>
        </div>

        <div
          className="overflow-hidden rounded-xlarge border shadow-[var(--shadow-floating-small)]"
          style={{
            backgroundColor: 'var(--terminal-bgColor)',
            borderColor: 'var(--terminal-borderColor)',
          }}
        >
          <div
            className="flex items-center gap-2 border-b px-4 py-3"
            style={{ borderColor: 'var(--terminal-borderColor)' }}
          >
            <span className="size-3 rounded-full" style={{ backgroundColor: 'var(--os-debian)' }} />
            <span
              className="size-3 rounded-full"
              style={{ backgroundColor: 'var(--module-directory)' }}
            />
            <span
              className="size-3 rounded-full"
              style={{ backgroundColor: 'var(--module-command)' }}
            />
            <span
              className="ml-3 font-mono text-body-small"
              style={{ color: 'var(--terminal-mutedColor)' }}
            >
              root@web-01
            </span>
          </div>
          <div
            className="flex flex-col gap-1.5 px-5 py-5 font-mono text-[13px] leading-relaxed"
            style={{ color: 'var(--terminal-fgColor)' }}
          >
            {RUN.map((line) => (
              <Line key={line.text} kind={line.kind} text={line.text} />
            ))}
          </div>
        </div>

        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {points.map((point) => (
            <li key={point.text} className="flex items-center gap-3 text-body-medium text-fg-muted">
              <span className="inline-flex size-8 items-center justify-center rounded-medium border border-border-default bg-default text-fg-accent">
                {point.icon}
              </span>
              {point.text}
            </li>
          ))}
        </ul>
      </div>
    </aside>
  )
}
