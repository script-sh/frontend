import { describe, expect, it } from 'vitest'
import en from '@/shared/i18n/messages/en.json'
import ru from '@/shared/i18n/messages/ru.json'
import { NOTIFICATION_EVENTS } from '../api/notifications'

type Tree = { [key: string]: string | Tree }

function dottedKeys(tree: Tree, path: string[] = []): string[] {
  return Object.entries(tree).flatMap(([key, value]) => {
    const here = [...path, key]
    const own = key.includes('.') ? [here.join(' > ')] : []
    return typeof value === 'string' ? own : [...own, ...dottedKeys(value, here)]
  })
}

function lookup(tree: Tree, path: string): string | undefined {
  let node: string | Tree | undefined = tree
  for (const part of path.split('.')) {
    node = typeof node === 'object' ? node[part] : undefined
  }
  return typeof node === 'string' ? node : undefined
}

describe('notification event labels', () => {
  it.each([
    ['en', en],
    ['ru', ru],
  ])('%s has no key with a dot, which next-intl refuses on every page', (_, messages) => {
    expect(dottedKeys(messages as Tree)).toEqual([])
  })

  it.each([
    ['en', en],
    ['ru', ru],
  ])('%s labels every event the server sends, looked up as events.<code>', (_, messages) => {
    const missing = NOTIFICATION_EVENTS.filter(
      (event) => lookup(messages as Tree, `workspaces.notifications.events.${event}`) === undefined,
    )
    expect(missing).toEqual([])
  })
})
