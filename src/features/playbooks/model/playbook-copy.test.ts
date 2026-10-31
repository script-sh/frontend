import { describe, expect, it } from 'vitest'
import en from '@/shared/i18n/messages/en.json'
import ru from '@/shared/i18n/messages/ru.json'

const FORBIDDEN = /\bcurl\b|\/pull\b|\bexecute\b|\brun\b|запуст|выполн/i

const EXEMPT = ['playbooks.delivery.', 'playbooks.settings.access.', 'playbooks.catalog.']

function leaves(node: unknown, path: string): Array<[string, string]> {
  if (typeof node === 'string') return [[path, node]]
  if (node === null || typeof node !== 'object') return []
  return Object.entries(node).flatMap(([key, value]) => leaves(value, `${path}.${key}`))
}

function overclaims(messages: unknown): string[] {
  return leaves(messages, 'playbooks')
    .filter(([path]) => !EXEMPT.some((prefix) => path.startsWith(prefix)))
    .filter(([, value]) => FORBIDDEN.test(value))
    .map(([path]) => path)
}

describe('playbook copy', () => {
  it.each([
    ['en', en.playbooks],
    ['ru', ru.playbooks],
  ])('%s claims no capability the client does not have', (_locale, messages) => {
    expect(overclaims(messages)).toEqual([])
  })

  it('still catches a forbidden word planted outside the two exempt namespaces', () => {
    const planted = {
      delivery: { title: 'curl this' },
      settings: { access: { section: 'run it' } },
      editor: { toolbar: { save: 'Save and run' } },
    }

    expect(overclaims(planted)).toEqual(['playbooks.editor.toolbar.save'])
  })

  it.each([
    ['en', en.playbooks],
    ['ru', ru.playbooks],
  ])('%s does say it in the two namespaces that earned it', (_locale, messages) => {
    const spoken = leaves(messages, 'playbooks')
      .filter(([path]) => EXEMPT.some((prefix) => path.startsWith(prefix)))
      .filter(([, value]) => FORBIDDEN.test(value))

    expect(spoken.length).toBeGreaterThan(0)
  })
})
