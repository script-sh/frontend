export const MCP_PLACEHOLDER = 'https://mcp.<your domain>/mcp'

export type ConnectSnippets = {
  address: string
  known: boolean
  claudeCode: string
  desktop: string
}

export function connectSnippets(secret: string, mcpUrl: string | null): ConnectSnippets {
  const known = mcpUrl !== null && mcpUrl !== ''
  const address = known ? mcpUrl : MCP_PLACEHOLDER
  return {
    address,
    known,
    claudeCode: `claude mcp add --transport http scriptsh ${address} \\\n  --header "Authorization: Bearer ${secret}"`,
    desktop: JSON.stringify(
      {
        mcpServers: {
          scriptsh: { type: 'http', url: address, headers: { Authorization: `Bearer ${secret}` } },
        },
      },
      null,
      2,
    ),
  }
}
