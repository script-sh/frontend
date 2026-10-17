import { describe, expect, it } from 'vitest'
import en from '@/shared/i18n/messages/en.json'
import ru from '@/shared/i18n/messages/ru.json'

const FORBIDDEN = /\bcurl\b|\/pull\b|\bexecute\b|\brun\b|запуст|выполн/i

function leaves(node: unknown, path: string): Array<[string, string]> {
  if (typeof node === 'string') return [[path, node]]
  if (node === null || typeof node !== 'object') return []
  return Object.entries(node).flatMap(([key, value]) => leaves(value, `${path}.${key}`))
}

describe('playbook copy', () => {
  it.each([
    ['en', en.playbooks],
    ['ru', ru.playbooks],
  ])('%s claims no capability the client does not have', (_locale, messages) => {
    const offenders = leaves(messages, 'playbooks').filter(([, value]) => FORBIDDEN.test(value))
    expect(offenders).toEqual([])
  })
})
