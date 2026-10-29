import type { ReactNode } from 'react'

export function AuthCard({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: string
  children: ReactNode
}): ReactNode {
  return (
    <div className="flex w-full flex-col">
      <div className="mb-8 flex flex-col gap-2">
        <h1 className="m-0 text-title-page text-fg-default">{title}</h1>
        {subtitle ? <p className="m-0 text-body-large text-fg-muted">{subtitle}</p> : null}
      </div>
      {children}
    </div>
  )
}
