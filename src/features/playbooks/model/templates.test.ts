import { describe, expect, it } from 'vitest'
import en from '@/shared/i18n/messages/en.json'
import ru from '@/shared/i18n/messages/ru.json'
import { validateEditorState } from './schemas'
import { requiredVariables } from './template-catalog'
import { PLAYBOOK_TEMPLATES, templateEditorState } from './templates'

describe('playbook templates', () => {
  it.each(PLAYBOOK_TEMPLATES.map((template) => [template.id, template] as const))(
    '%s passes the same checks Publish runs',
    (_id, template) => {
      const state = templateEditorState(template, 'From a template')

      expect(validateEditorState(state, 'create')).toEqual([])
    },
  )

  it('gives every step fresh keys, so two playbooks from one template share no list identity', () => {
    const [first] = PLAYBOOK_TEMPLATES
    if (first === undefined) throw new Error('no templates')

    const once = templateEditorState(first, 'a').steps.map((step) => step.key)
    const twice = templateEditorState(first, 'b').steps.map((step) => step.key)

    expect(once.filter((key) => twice.includes(key))).toEqual([])
  })

  it.each([
    ['en', en.playbooks.templates.items],
    ['ru', ru.playbooks.templates.items],
  ])('%s names and describes every template', (_locale, items) => {
    for (const template of PLAYBOOK_TEMPLATES) {
      expect(items).toHaveProperty([template.id, 'title'])
      expect(items).toHaveProperty([template.id, 'description'])
    }
  })

  it('lists each variable a template refuses to go on without, once, and none for the rest', () => {
    const byId = (id: string) => {
      const found = PLAYBOOK_TEMPLATES.find((template) => template.id === id)
      if (found === undefined) throw new Error(id)
      return requiredVariables(found)
    }

    expect(byId('wordpressCompose')).toEqual([
      'WORDPRESS_DB_PASSWORD',
      'WORDPRESS_DB_ROOT_PASSWORD',
    ])
    expect(byId('postgresCompose')).toEqual(['POSTGRES_PASSWORD'])
    expect(byId('caddyCompose')).toEqual([])
    expect(byId('nginx')).toEqual([])
  })
})
