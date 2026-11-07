import { describe, expect, it } from 'vitest'
import { connectSnippets, MCP_PLACEHOLDER } from './connect-snippets'

describe('connectSnippets', () => {
  it.each([null, ''])('falls back to the placeholder when the address is %j', (url) => {
    const snippets = connectSnippets('ssok_x', url)
    expect(snippets.known).toBe(false)
    expect(snippets.claudeCode).toContain(MCP_PLACEHOLDER)
  })

  it('puts the configured address and the key in both snippets', () => {
    const snippets = connectSnippets('ssok_x', 'https://mcp.example.com/mcp')
    expect(snippets.claudeCode).toContain('https://mcp.example.com/mcp')
    expect(JSON.parse(snippets.desktop).mcpServers.scriptsh.headers.Authorization).toBe(
      'Bearer ssok_x',
    )
  })
})
