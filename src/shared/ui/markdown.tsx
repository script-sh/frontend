import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { type Block, type Inline, parseMarkdown } from '@/shared/lib/markdown/parse-markdown'
import { CopyCorner } from './copy-block'

function CodeBlock({ text }: { text: string }): ReactNode {
  const t = useTranslations('common.copy')
  return (
    <CopyCorner value={text} label={t('code')}>
      <pre className="m-0 overflow-x-auto rounded-medium bg-neutral-muted py-3 pr-12 pl-3 font-mono text-body-small">
        <code>{text}</code>
      </pre>
    </CopyCorner>
  )
}

function renderInlines(inlines: readonly Inline[]): ReactNode[] {
  const out: ReactNode[] = []
  let key = 0
  for (const inline of inlines) {
    key += 1
    switch (inline.type) {
      case 'text':
        out.push(inline.text)
        break
      case 'br':
        out.push(<br key={key} />)
        break
      case 'strong':
        out.push(
          <strong key={key} className="text-weight-semibold">
            {renderInlines(inline.children)}
          </strong>,
        )
        break
      case 'em':
        out.push(<em key={key}>{renderInlines(inline.children)}</em>)
        break
      case 'code':
        out.push(
          <code
            key={key}
            className="rounded-medium bg-neutral-muted px-1.5 py-0.5 font-mono text-[0.9em]"
          >
            {inline.text}
          </code>,
        )
        break
    }
  }
  return out
}

function renderBlocks(blocks: readonly Block[]): ReactNode[] {
  const out: ReactNode[] = []
  let key = 0
  for (const block of blocks) {
    key += 1
    if (block.type === 'paragraph') {
      out.push(
        <p key={key} className="m-0 break-words">
          {renderInlines(block.children)}
        </p>,
      )
    } else if (block.type === 'code') {
      out.push(<CodeBlock key={key} text={block.text} />)
    } else {
      const items: ReactNode[] = []
      let itemKey = 0
      for (const item of block.items) {
        itemKey += 1
        items.push(
          <li key={itemKey} className="break-words pl-1">
            {renderInlines(item.inlines)}
            {item.nested.length > 0 ? (
              <div className="mt-1 flex flex-col gap-1">{renderBlocks(item.nested)}</div>
            ) : null}
          </li>,
        )
      }
      const className = `m-0 flex flex-col gap-1 pl-6 ${block.ordered ? 'list-decimal' : 'list-disc'}`
      out.push(
        block.ordered ? (
          <ol key={key} className={className}>
            {items}
          </ol>
        ) : (
          <ul key={key} className={className}>
            {items}
          </ul>
        ),
      )
    }
  }
  return out
}

export function Markdown({ text }: { text: string }): ReactNode {
  return (
    <div className="flex flex-col gap-3 text-body-medium">{renderBlocks(parseMarkdown(text))}</div>
  )
}
