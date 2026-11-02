import type { ReactNode } from 'react'

export type SectionLink = { id: string; title: string }

export function SectionLayout({
  label,
  sections,
  children,
}: {
  label: string
  sections: readonly SectionLink[]
  children: ReactNode
}): ReactNode {
  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[11rem_minmax(0,1fr)]">
      <nav aria-label={label} className="lg:sticky lg:top-8">
        <ul className="m-0 flex list-none gap-1 p-0 lg:flex-col">
          {sections.map((section) => (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                className="block rounded-medium px-3 py-1.5 text-body-medium text-fg-muted hover:bg-neutral-muted hover:text-fg-default"
              >
                {section.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="flex min-w-0 flex-col gap-10">{children}</div>
    </div>
  )
}

export function SectionGroup({
  id,
  title,
  children,
}: {
  id: string
  title: string
  children: ReactNode
}): ReactNode {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="flex max-w-[var(--container-md)] scroll-mt-8 flex-col gap-6"
    >
      <h2 id={`${id}-title`} className="m-0 text-title-medium">
        {title}
      </h2>
      {children}
    </section>
  )
}
