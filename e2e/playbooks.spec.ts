import { expect, test } from './fixtures/account'

const TITLE = 'Nginx on a fresh box'
const RENAMED = 'Nginx, renamed'
const EXPLAINER = /A playbook is an ordered list of typed steps/
const SCRIPT = 'set -eu\necho hello\n'

test('a playbook is created, read, grown, republished, renamed and deleted', async ({
  page,
  account,
}) => {
  await expect(page.getByText(EXPLAINER)).toBeVisible()
  await page.getByRole('button', { name: 'Account menu' }).click()
  await expect(page.getByText(`Signed in as @${account.username}`)).toBeVisible()
  await page.keyboard.press('Escape')

  await page.getByRole('complementary').getByRole('button', { name: 'New playbook' }).click()
  await page.getByRole('button', { name: /Blank playbook/ }).click()
  await page.getByLabel('Title', { exact: true }).fill(TITLE)
  await page.getByLabel('Quick add', { exact: true }).fill('package nginx')
  await page.getByLabel('Quick add', { exact: true }).press('Enter')
  await expect(page.getByLabel('Package name')).toHaveValue('nginx')

  await page.getByRole('button', { name: 'Publish version' }).click()
  await page.waitForURL(/\/playbooks\/[0-9a-f-]{36}$/)
  const readUrl = page.url()

  await expect(page.getByText('Current version').locator('xpath=..')).toContainText('Version 1')
  await expect(page.getByRole('textbox')).toHaveCount(0)
  await page.getByRole('main').getByRole('link', { name: 'Steps', exact: true }).click()
  await page.waitForURL(/\/steps$/)

  const stepToggle = page.getByRole('button', { name: /Package/ })
  await expect(stepToggle).toHaveAttribute('aria-expanded', 'false')
  await expect(page.getByTitle(/^[0-9a-f]{64}$/)).toBeVisible()

  await stepToggle.click()
  await expect(stepToggle).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByRole('definition').filter({ hasText: /^nginx$/ })).toBeVisible()

  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name: 'Playbooks' })
    .click()
  await page.waitForURL('/playbooks')
  await page.getByRole('main').getByRole('link', { name: new RegExp(TITLE) }).first().click()
  await page.waitForURL(readUrl)

  await page.getByRole('link', { name: 'Edit', exact: true }).click()
  await page.waitForURL(/\/edit$/)

  await page.getByRole('button', { name: 'Add step' }).click()
  await page.getByRole('menuitem', { name: 'Shell script' }).click()
  await page.getByLabel('Script', { exact: true }).fill(SCRIPT)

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
  await expect(page).toHaveURL(/\/edit$/)

  await page.getByRole('button', { name: 'Publish version' }).click()
  await expect(page.getByText(/No changes to publish/)).toBeVisible()
  await expect(page.getByText('Version 2 published.')).toHaveCount(0)
  await expect(page.getByLabel('Script', { exact: true })).toHaveValue(SCRIPT)

  await page.getByLabel('Script', { exact: true }).fill(`${SCRIPT}echo again\n`)
  await page
    .getByRole('navigation', { name: 'Playbook' })
    .getByRole('link', { name: TITLE })
    .click()
  await page.waitForURL(readUrl)

  await expect(page.getByText(/unsaved changes/)).toBeVisible()
  await expect(page.getByRole('button', { name: /Discard/ })).toHaveCount(0)
  await page.getByRole('main').getByRole('link', { name: 'Steps', exact: true }).click()
  await page.waitForURL(/\/steps$/)
  await page.getByRole('button', { name: /Shell/ }).click()
  await expect(page.getByText('echo again')).toHaveCount(0)

  await page.getByRole('link', { name: 'Continue editing' }).click()
  await page.waitForURL(/\/edit$/)
  await expect(page.getByLabel('Script', { exact: true })).toHaveValue(`${SCRIPT}echo again\n`)

  await page
    .getByRole('navigation', { name: 'Playbook' })
    .getByRole('link', { name: TITLE })
    .click()
  await page.waitForURL(readUrl)
  await page.getByRole('link', { name: 'Versions' }).click()
  await page.waitForURL(/\/versions$/)
  await expect(page.getByText('Version 2')).toBeVisible()
  await expect(page.getByText('current')).toBeVisible()
  await page.getByRole('link', { name: 'Open' }).first().click()
  await page.waitForURL(/\/versions\/[0-9a-f-]{36}$/)
  await expect(page.getByTitle(/^[0-9a-f]{64}$/).first()).toBeVisible()
  await expect(page.getByRole('link', { name: 'Versions' })).toHaveAttribute(
    'aria-current',
    'page',
  )

  await page.getByRole('main').getByRole('link', { name: 'Settings' }).click()
  await page.waitForURL(/\/settings$/)
  await page.getByLabel('Title', { exact: true }).fill(RENAMED)
  await page.getByRole('button', { name: 'Rename' }).click()
  await expect(
    page.getByRole('navigation', { name: 'Playbook' }).getByRole('link', { name: RENAMED }),
  ).toBeVisible()

  await page.getByRole('button', { name: 'Delete this playbook' }).click()
  const confirmation = page.getByLabel('Type the title exactly to confirm')
  const confirm = page.getByRole('button', { name: 'Delete', exact: true })

  await confirmation.fill('Nginx')
  await expect(confirm).toHaveAttribute('aria-disabled', 'true')
  await confirm.click({ force: true })
  await expect(confirmation).toBeVisible()
  expect(page.url()).toContain('/settings')

  await confirmation.fill(RENAMED)
  await expect(confirm).not.toHaveAttribute('aria-disabled', 'true')
  await confirm.click()

  await page.waitForURL('/playbooks')
  await expect(page.getByText(EXPLAINER)).toBeVisible()
})
