import { test as base, type Page } from '@playwright/test'
import { requireMonolith } from './api'

export type ThrowawayAccount = { email: string; username: string; password: string }

function freshAccount(): ThrowawayAccount {
  const stamp = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`
  return {
    email: `e2e-${stamp}@e2e-playbooks.dev`,
    username: `e2e${stamp}`.slice(0, 30),
    password: 'correct horse battery staple',
  }
}

export async function registerThrough(page: Page, account: ThrowawayAccount): Promise<void> {
  await page.goto('/signup')
  await page.getByLabel('Email', { exact: true }).fill(account.email)
  await page.getByLabel('Password', { exact: true }).fill(account.password)
  await page.getByLabel('Username', { exact: true }).fill(account.username)
  await page.getByRole('button', { name: 'Create account' }).click()
  await page.waitForURL('/')
}

export const test = base.extend<{ account: ThrowawayAccount }>({
  account: async ({ page }, use) => {
    await requireMonolith()
    const account = freshAccount()
    await registerThrough(page, account)
    await use(account)
  },
})

export { expect } from '@playwright/test'
