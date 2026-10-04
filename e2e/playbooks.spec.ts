import { expect, test } from './fixtures/account'

const TITLE = 'Nginx on a fresh box'
const EXPLAINER = /A playbook is an ordered list of typed steps/

test('a playbook can be created, grown, republished and deleted', async ({ page, account }) => {
  await expect(page.getByText(EXPLAINER)).toBeVisible()
  await page.getByRole('button', { name: 'Account menu' }).click()
  await expect(page.getByText(`Signed in as @${account.username}`)).toBeVisible()
  await page.keyboard.press('Escape')

  await page.getByRole('main').getByRole('link', { name: 'New playbook' }).click()
  await page.getByLabel('Title', { exact: true }).fill(TITLE)
  await page.getByLabel('Quick add', { exact: true }).fill('package nginx')
  await page.getByLabel('Quick add', { exact: true }).press('Enter')
  await expect(page.getByLabel('Package name')).toHaveValue('nginx')

  await page.getByRole('button', { name: 'Publish version' }).click()
  await page.waitForURL(/\/playbooks\/[0-9a-f-]{36}$/)
  const playbookUrl = page.url()

  await page.getByRole('link', { name: 'Playbooks' }).click()
  await page.waitForURL('/')
  await expect(page.getByRole('link', { name: new RegExp(TITLE) })).toBeVisible()
  await expect(page.getByText(/Version 1/)).toBeVisible()

  await page.getByRole('link', { name: new RegExp(TITLE) }).click()
  await page.getByRole('button', { name: 'Add step' }).click()
  await page.getByRole('menuitem', { name: 'Shell script' }).click()
  await page.getByLabel('Script', { exact: true }).fill('set -eu\necho hello\n')

  await page.getByRole('button', { name: 'Add step' }).click()
  await page.getByRole('menuitem', { name: 'Directory' }).click()
  await page.getByLabel('Path', { exact: true }).fill('/srv/app')
  await page.getByLabel('Mode', { exact: true }).fill('zzz')
  await page.getByRole('button', { name: 'Publish version' }).click()
  await expect(page.getByLabel('Mode', { exact: true })).toHaveAttribute('aria-invalid', 'true')
  await expect(page.getByText("String should match pattern '^[0-7]{3,4}$'")).toBeVisible()
  await page.getByLabel('Mode', { exact: true }).fill('0700')

  await page.getByRole('button', { name: 'Publish version' }).click()
  await expect(page.getByText('Version 2 published.')).toBeVisible()

  await page.getByRole('button', { name: 'Publish version' }).click()
  await expect(page.getByText(/No changes to publish/)).toBeVisible()
  await expect(page.getByText('Version 2 published.')).toHaveCount(0)
  await expect(page.getByLabel('Script', { exact: true })).toHaveValue('set -eu\necho hello\n')

  await page.getByRole('button', { name: 'More actions' }).click()
  await page.getByRole('menuitem', { name: 'Version history' }).click()
  await page.waitForURL(/\/versions$/)
  await expect(page.getByText('Version 2')).toBeVisible()
  await expect(page.getByText('current')).toBeVisible()
  await page.getByRole('link', { name: 'Back to the playbook' }).click()
  await page.waitForURL(playbookUrl)

  await page.getByRole('button', { name: 'Delete this playbook' }).click()
  const confirmation = page.getByLabel('Type the title exactly to confirm')
  const confirm = page.getByRole('button', { name: 'Delete', exact: true })

  await confirmation.fill('Nginx')
  await expect(confirm).toHaveAttribute('aria-disabled', 'true')
  await confirm.click({ force: true })
  await expect(confirmation).toBeVisible()
  expect(page.url()).toBe(playbookUrl)

  await confirmation.fill(TITLE)
  await expect(confirm).not.toHaveAttribute('aria-disabled', 'true')
  await confirm.click()

  await page.waitForURL('/')
  await expect(page.getByText(EXPLAINER)).toBeVisible()
})
