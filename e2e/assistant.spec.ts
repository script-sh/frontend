import { expect, test } from './fixtures/account'

test('a chat is started, answered, renamed, found after a reload and deleted', async ({
  page,
  account,
}) => {
  expect(account.username).not.toBe('')
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Assistant' }).click()
  await page.waitForURL('/assistant')

  await page.getByRole('textbox', { name: 'Message the assistant' }).fill('hello there')
  await page.getByRole('button', { name: 'Send', exact: true }).click()
  await page.waitForURL(/\/assistant\/[0-9a-f-]{36}$/)
  await expect(page.getByRole('main').getByText('hello there').first()).toBeVisible()
  await expect(page.getByText('Working…')).toHaveCount(0, { timeout: 30_000 })

  const chats = page.getByRole('navigation', { name: 'Chats' })
  await chats.getByRole('button', { name: 'Chat actions' }).click()
  await page.getByRole('menuitem', { name: 'Rename' }).click()
  await page.getByLabel('Chat title').fill('Nginx plan')
  await page.getByLabel('Chat title').press('Enter')
  await expect(chats.getByText('Nginx plan')).toBeVisible()

  await page.reload()
  await expect(chats.getByText('Nginx plan')).toBeVisible()

  await chats.getByRole('button', { name: 'Chat actions' }).click()
  await page.getByRole('menuitem', { name: 'Delete' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click()
  await page.waitForURL('/assistant')
  await expect(chats.getByText('Nginx plan')).toHaveCount(0)
})
