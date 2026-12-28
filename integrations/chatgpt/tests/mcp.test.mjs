import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import http from 'node:http';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { createHttpServer } from '../server.mjs';
import { createRecipe, definitions } from '../recipes.mjs';

test('recipes validate shape, dimensions and limits',()=>{
  assert.equal(createRecipe('compress_image',{maxBytes:30_000}).maxBytes,30_000);
  assert.equal(createRecipe('crop_image',{}).crop,undefined);
  assert.equal(createRecipe('convert_image',{format:'png'}).format,'png');
  for(const args of [{maxBytes:99},{maxBytes:21*1024*1024},{maxBytes:100,file:'secret'},{maxBytes:100,quality:3}])assert.throws(()=>createRecipe('compress_image',args));
  assert.throws(()=>createRecipe('resize_image',{width:8192,height:8192}));
  assert.throws(()=>createRecipe('crop_image',{crop:{x:8000,y:0,width:300,height:500}}));
  assert.throws(()=>createRecipe('constructor',{}));
});
test('MCP SDK discovers tools, returns recipe, reads UI, rejects invalid inputs and HTTP requests',async()=>{
  const hosts=['127.0.0.1'];
  const server=createHttpServer({widgetHtml:'<p>Widget</p>',allowedHosts:hosts});
  // Dynamic test port: set the Host header explicitly on the client transport.
  server.listen(0,'127.0.0.1');await once(server,'listening');
  const base='http://127.0.0.1:'+server.address().port;
  hosts.push(new URL(base).host);
  const transport=new StreamableHTTPClientTransport(new URL(base+'/mcp'));
  const client=new Client({name:'integration-test',version:'1.0.0'},{capabilities:{}});
  try{
    await client.connect(transport);
    const listed=await client.listTools();
    assert.deepEqual(listed.tools.map(x=>x.name).sort(),Object.keys(definitions).sort());
    assert.equal(listed.tools[0]._meta.ui.resourceUri,'ui://toolvines/image-editor.html');
    const result=await client.callTool({name:'prepare_photo',arguments:{width:300,height:300,maxBytes:30000,format:'jpeg'}});
    assert.equal(result.structuredContent.status,'awaiting_local_file');
    assert.equal(result.structuredContent.recipe.width,300);
    assert.equal(result.structuredContent.recipe.maxBytes,30_000);
    const resource=await client.readResource({uri:'ui://toolvines/image-editor.html'});
    assert.match(resource.contents[0].text,/Widget/);
    assert.deepEqual(resource.contents[0]._meta.ui.csp.connectDomains,[]);
    const invalid=await client.callTool({name:'compress_image',arguments:{maxBytes:-1}});
    assert.equal(invalid.isError,true);
    const blocked=await fetch(base+'/mcp',{method:'POST',headers:{Host:'127.0.0.1',Origin:'https://evil.example','Content-Type':'application/json'},body:'{}'});
    assert.equal(blocked.status,403);
    const blockedHost=await new Promise((resolve,reject)=>{const req=http.request(base+'/mcp',{method:'POST',headers:{Host:'evil.example','Content-Type':'application/json'}},response=>{response.resume();resolve(response.statusCode);});req.on('error',reject);req.end('{}');});
    assert.equal(blockedHost,403);
    const large=await fetch(base+'/mcp',{method:'POST',headers:{Host:'127.0.0.1','Content-Type':'application/json'},body:'x'.repeat(17000)});
    assert.equal(large.status,413);
    const get=await fetch(base+'/mcp',{headers:{Host:'127.0.0.1'}});
    assert.equal(get.status,405);
  }finally{await client.close();server.closeAllConnections();server.close();}
});
