import type { ReactNode } from 'react'
import { routes } from '@/shared/config/routes'
import { Link } from '@/shared/ui/link'

export type TagListProps = { tags: readonly string[]; limit?: number; linked?: boolean }

const CHIP =
  'inline-flex items-center rounded-full border border-border-default bg-neutral-muted px-2 py-px font-mono text-body-small text-fg-muted'

export function TagList({ tags, limit, linked = true }: TagListProps): ReactNode {
  const shown = limit === undefined ? tags : tags.slice(0, limit)
  const hidden = tags.length - shown.length

  return (
    <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
      {shown.map((tag) => (
        <li key={tag}>
          {linked ? (
            <Link
              href={routes.playbooks({ tag })}
              variant="plain"
              className={`${CHIP} transition-colors duration-[var(--duration-fast)] hover:border-border-neutral-emphasis hover:text-fg-default`}
            >
              {tag}
            </Link>
          ) : (
            <span className={CHIP}>{tag}</span>
          )}
        </li>
      ))}
      {hidden > 0 ? (
        <li>
          <span className={CHIP}>+{hidden}</span>
        </li>
      ) : null}
    </ul>
  )
}
