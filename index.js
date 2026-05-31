#!/usr/bin/env node
const { McpServer } = require('@modelcontextprotocol/sdk/server/mcp.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const { registerTools } = require('./lib/mcp-tools');

const server = new McpServer({
  name: 'xmind-server',
  version: '2.1.0'
});

registerTools(server);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  process.stderr.write('[xmind-server] v2.1.0 Running on stdio\n');
}

main().catch(err => {
  process.stderr.write(`[xmind-server] Fatal: ${err.message}\n`);
  process.exit(1);
});
