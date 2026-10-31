import { describe, expect, it } from 'vitest'
import { checkCommand, verifiedCommand } from './pull-url'

const KEY = 'RWSMHBdIrUUaTwOhB7/zzhC+HXDdGOdLwJln5NYwm6UNXx3chmQSVTG4'
const PINNED = { kind: 'pinned', versionId: 'v-1' } as const

describe('verifiedCommand', () => {
  it('fetches the signature before the script, so a one-time link spends its use on the script', () => {
    const command = verifiedCommand(PINNED, KEY, { report: false, token: false })

    const signature = command.indexOf('/pull/v-1/signature')
    const script = command.indexOf('/pull/v-1 -o')
    expect(signature).toBeGreaterThan(-1)
    expect(script).toBeGreaterThan(signature)
  })

  it('runs nothing before minisign has accepted the bytes, and sends the token on both fetches', () => {
    const command = verifiedCommand(PINNED, KEY, { report: true, token: true })
    const steps = command.split(' && ')

    expect(steps.at(-2)).toBe(`minisign -Vqm "$d/s.sh" -x "$d/s.minisig" -P ${KEY}`)
    expect(steps.at(-1)).toMatch(
      /^SCRIPTSH_REPORT=\S+ SCRIPTSH_TOKEN="\$SCRIPTSH_TOKEN" bash "\$d\/s\.sh"$/,
    )
    expect(
      steps.filter((step) => step.includes('Authorization: Bearer $SCRIPTSH_TOKEN')),
    ).toHaveLength(2)
  })
})

describe('checkCommand', () => {
  it('puts the check on the bash side of the pipe, where the script can see it', () => {
    const [fetch, run] = checkCommand(PINNED, { token: true }).split(' | ')

    expect(fetch).not.toContain('SCRIPTSH_CHECK')
    expect(run).toMatch(
      /^SCRIPTSH_CHECK=1 SCRIPTSH_REPORT=\S+ SCRIPTSH_TOKEN="\$SCRIPTSH_TOKEN" bash$/,
    )
  })
})
