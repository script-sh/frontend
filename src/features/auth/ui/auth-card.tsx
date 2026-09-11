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
      <div className="mb-6 text-center">
        <h1 className="text-title-page text-fg-default">{title}</h1>
        {subtitle ? <p className="text-title-page text-fg-subtle">{subtitle}</p> : null}
      </div>
      {children}
    </div>
  )
}
