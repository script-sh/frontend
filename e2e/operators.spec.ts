import { expect, test } from './fixtures/account'

const MCP_URL = process.env.NEXT_PUBLIC_MCP_URL || 'http://localhost:8001/mcp'

async function callTool(key: string, name: string, args: Record<string, unknown>) {
  const response = await fetch(MCP_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }),
  })
  expect(response.ok).toBe(true)
  const body = (await response.json()) as {
    result: { isError?: boolean; structuredContent: Record<string, unknown> }
  }
  expect(body.result.isError ?? false).toBe(false)
  return body.result.structuredContent
}

test('an agent proposes over MCP with a key made here, and an admin approves it in the inbox', async ({
  page,
  account,
}) => {
  expect(account.username).not.toBe('')
  await page.getByRole('button', { name: 'Switch workspace' }).click()
  await page.getByRole('menuitem', { name: 'New organisation' }).click()
  await page.getByLabel('Name', { exact: true }).fill(`Agents ${Date.now().toString(36)}`)
  await page.getByRole('button', { name: 'Create', exact: true }).click()
  await page.waitForURL(/\/workspaces\/[0-9a-f-]{36}$/)
  const workspaceUrl = page.url()

  await page.getByRole('complementary').getByRole('button', { name: 'New playbook' }).click()
  await page.getByRole('button', { name: /Blank playbook/ }).click()
  await page.getByLabel('Title', { exact: true }).fill('Web')
  await page.getByLabel('Quick add', { exact: true }).fill('package nginx')
  await page.getByLabel('Quick add', { exact: true }).press('Enter')
  await page.getByRole('button', { name: 'Publish version' }).click()
  await page.waitForURL(/\/playbooks\/[0-9a-f-]{36}$/)
  const playbookId = page.url().split('/').pop() ?? ''

  await page.goto(`${workspaceUrl}?tab=operators`)
  await page.getByRole('button', { name: 'New operator' }).click()
  await page.getByLabel('Name', { exact: true }).fill('e2e-agent')
  await page.locator('label:has(input[value="propose"])').click()
  await page.getByRole('button', { name: 'Create operator' }).click()
  const key = (await page.locator('pre').filter({ hasText: /^ssok_/ }).textContent()) ?? ''
  expect(key).toMatch(/^ssok_/)
  await page.getByRole('button', { name: 'I have saved it' }).click()
  await expect(page.locator('pre').filter({ hasText: /^ssok_/ })).toHaveCount(0)

  const playbook = await callTool(key, 'get_playbook', { playbook_id: playbookId })
  const steps = (playbook.steps as { payload: unknown }[]).map((step) => ({ payload: step.payload }))
  const opened = await callTool(key, 'open_change_request', {
    playbook_id: playbookId,
    steps: [...steps, { payload: { module: 'package', name: 'jq' } }],
    rationale: 'jq is needed for health checks',
  })
  expect(opened.state).toBe('pending')

  await page.reload()
  const requests = page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: /Requests/ })
  await expect(requests).toContainText('1')
  await requests.click()
  await page.getByRole('main').getByRole('link', { name: 'Web' }).click()
  await page.waitForURL(/\/requests\/[0-9a-f-]{36}$/)
  await expect(page.getByText('jq is needed for health checks')).toBeVisible()

  await page.getByRole('button', { name: 'Approve and publish' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Approve and publish' }).click()
  await expect(page.getByRole('link', { name: 'Open the version it became' })).toBeVisible()
  await expect(requests).not.toContainText('1')
})
