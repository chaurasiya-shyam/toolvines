import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';

const endpoint = new URL(process.env.MCP_PUBLIC_URL ?? 'invalid');
if(endpoint.protocol!=='https:' || endpoint.username || endpoint.password || endpoint.search || endpoint.hash || endpoint.pathname!='/mcp' || !(endpoint.hostname==='toolvines.com'||endpoint.hostname.endsWith('.toolvines.com')))throw new Error('Set MCP_PUBLIC_URL to the actual verified HTTPS ToolVines /mcp endpoint.');
const manifest = JSON.parse(await readFile('submission/plugin.json','utf8'));
const review = manifest.extensions['com.openai'].review;
const demo = new URL(process.env.MCP_DEMO_URL??'invalid');
if(demo.protocol!=='https:'||demo.username||demo.password)throw new Error('Set MCP_DEMO_URL to the reviewer-accessible recording URL.');
review.demo_recording_url=demo.href;
await mkdir('dist/submission/assets',{recursive:true});
await writeFile('dist/submission/plugin.json',JSON.stringify(manifest,null,2)+'\n');
await writeFile('dist/submission/mcp.json',JSON.stringify({
  $schema:'https://agent-plugins.org/schemas/1.0.0/mcp.schema.json',
  mcpServers:{toolvines:{type:'streamable-http',url:endpoint.href,extensions:{'com.openai':{auth:{type:'none'}}}}}
},null,2)+'\n');
await cp('submission/skills','dist/submission/skills',{recursive:true});
await cp('../../public/icon-192.png','dist/submission/assets/logo.png');
execFileSync('zip',['-q','-r','../toolvines-image-studio.zip','plugin.json','mcp.json','skills','assets'],{cwd:'dist/submission'});
console.log('Created dist/toolvines-image-studio.zip; manually verify endpoint, listing, privacy policy and review artifacts before review.');
