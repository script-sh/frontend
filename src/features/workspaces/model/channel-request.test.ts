import { describe, expect, it } from 'vitest'
import { channelRequest } from './channel-request'

describe('channelRequest', () => {
  it('sends nothing for a channel with no events, which would never hear anything', () => {
    expect(channelRequest('email', 'a@example.com', new Set())).toBeNull()
  })

  it('sends nothing for a webhook the server will refuse as not https', () => {
    expect(
      channelRequest('webhook', 'http://hooks.example.com', new Set(['run.failed'])),
    ).toBeNull()
  })
})
