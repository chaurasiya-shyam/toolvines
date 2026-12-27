import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { z } from 'zod';
import { definitions, createRecipe, recipeSchema } from './recipes.mjs';

const URI = 'ui://toolvines/image-editor.html';
const MAX_REQUEST = 16_384;
const outputSchema = { status: z.literal('awaiting_local_file'), recipe: recipeSchema };

export function buildMcpServer(widgetHtml) {
  const server = new McpServer({ name: 'toolvines-image-tools', version: '0.1.0' }, {
    instructions: 'Open an image editor with requested settings, then ask the user to select a non-sensitive ordinary image in the widget and process it locally. Do not ask for government IDs or secrets. A recipe is not proof that a file was processed; do not say processing succeeded until the user sees locally validated results.'
  });
  server.registerResource('ToolVines Image Editor', URI, {
    description: 'Local-only interactive image editor', mimeType: 'text/html;profile=mcp-app'
  }, async () => ({
    contents: [{
      uri: URI, mimeType: 'text/html;profile=mcp-app', text: widgetHtml,
      _meta: { ui: { prefersBorder: true, csp: { connectDomains: [], resourceDomains: [] } }, 'openai/widgetCSP': { connect_domains: [], resource_domains: [] }, 'openai/widgetDescription': 'Select and transform an ordinary image locally in the widget.' }
    }]
  }));
  for (const [name, def] of Object.entries(definitions)) {
    server.registerTool(name, {
      title: def.title, description: def.description, inputSchema: def.schema, outputSchema,
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      _meta: { ui: { resourceUri: URI }, 'openai/outputTemplate': URI, 'openai/toolInvocation/invoking': 'Preparing image editor…', 'openai/toolInvocation/invoked': 'Image editor ready' },
    }, async (args) => {
      try {
        const recipe = createRecipe(name, args);
        return { structuredContent: { status: 'awaiting_local_file', recipe }, content: [{ type: 'text', text: 'Image editor is ready. Select an ordinary non-sensitive image in the widget, review the settings, and process locally. No image has been processed yet.' }] };
      } catch {
        return { isError: true, content: [{type: 'text', text: 'Invalid image settings. Check dimensions and byte limits.'}] };
      }
    });
  }
  return server;
}
function plain(res, status, msg) {
  res.writeHead(status, {'Content-Type':'text/plain; charset=utf-8', 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff'});
  res.end(msg);
}
async function body(req) {
  if (Number(req.headers['content-length']) > MAX_REQUEST) throw new Error('too-large');
  const chunks = []; let size = 0;
  for await (const item of req) {
    size += item.length; if (size > MAX_REQUEST) throw new Error('too-large');
    chunks.push(item);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
export function createHttpServer({ widgetHtml, allowedHosts = ['localhost:8787','127.0.0.1:8787'], allowedOrigins = [] }) {
  if (!widgetHtml || !allowedHosts.length) throw new Error('Widget and explicit allowed hosts are required.');
  const httpServer = http.createServer(async (req, res) => {
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    if (!allowedHosts.includes(req.headers.host) || (req.headers.origin && !allowedOrigins.includes(req.headers.origin))) return plain(res, 403, 'Forbidden');
    if (req.method === 'GET' && req.url === '/healthz') return plain(res, 200, 'OK');
    if (req.url !== '/mcp') return plain(res, 404, 'Not found');
    if (req.method !== 'POST') { res.setHeader('Allow','POST'); return plain(res, 405, 'Method not allowed'); }
    if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json') return plain(res, 415, 'JSON required');
    let data;
    try { data = await body(req); }
    catch (err) { return plain(res, err.message === 'too-large' ? 413 : 400, 'Invalid request'); }
    const server = buildMcpServer(widgetHtml);
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
    try {
      await server.connect(transport);
      await transport.handleRequest(req,res,data);
    } catch {
      if (!res.headersSent) plain(res,500,'MCP request failed');
      else if (!res.writableEnded) res.end();
    } finally { await server.close(); }
  });
  httpServer.requestTimeout = 15_000;
  httpServer.headersTimeout = 10_000;
  return httpServer;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT ?? '8787');
  const host = process.env.BIND_HOST ?? '127.0.0.1';
  const hosts = process.env.MCP_ALLOWED_HOSTS?.split(',').map(s=>s.trim()).filter(Boolean) ?? [`localhost:${port}`,`127.0.0.1:${port}`];
  const origins = process.env.MCP_ALLOWED_ORIGINS?.split(',').map(s=>s.trim()).filter(Boolean) ?? [];
  const widgetHtml = await readFile(new URL('./dist/widget.html', import.meta.url), 'utf8');
  createHttpServer({ widgetHtml, allowedHosts: hosts, allowedOrigins: origins }).listen(port, host, () => console.log(`ToolVines MCP ready on port ${port}`));
}
