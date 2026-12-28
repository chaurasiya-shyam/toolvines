import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
const root=path.resolve('integrations/form-assistant/dist');
const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.wasm':'application/wasm','.gz':'application/octet-stream'};
const server=createServer(async(req,res)=>{
 try{
 const file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
 if(!file.startsWith(root+path.sep))throw new Error();
 res.setHeader('Content-Type',types[path.extname(file)]??'application/octet-stream');
 res.end(await readFile(file));
 }catch{res.statusCode=404;res.end()}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try{
 const base='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
 const ctx=await browser.newContext();const requests=[];
 await ctx.route('**/*',route=>{const url=route.request().url();if(!url.startsWith(base+'/')&&!url.startsWith('blob:')){requests.push(url);return route.abort()}return route.continue()});
 const page=await ctx.newPage();
 // This harness exercises the bundled panel in a real browser with a mocked
 // extension bridge. The separately documented extension/manual smoke checks
 // cover the activeTab grant and Chrome side-panel lifecycle.
 await page.addInitScript(()=>{const noop={addListener(){}};window.chrome={runtime:{getURL:p=>location.origin+'/'+p},tabs:{onActivated:noop,onUpdated:noop,query:async()=>[{id:1,url:'https://example.test/form'}]},scripting:{executeScript:async({args})=>args[0]==='scan'?[{documentId:'doc',result:{ok:true,url:'https://example.test',fields:[{id:'0',label:'Full Name',name:'name',required:true,type:'text',options:[],maxLength:100}]}}]:args[0]==='scan-photo'?[{documentId:'doc',result:{ok:true,url:'https://example.test',fields:[{id:'0',label:'Applicant photo'}]}}]:args[0]==='attach-photo'?[{result:{ok:true,status:'attached'}}]:[{result:{ok:true,results:args[1].changes.map(c=>({id:c.id,status:'filled'}))}}]}}});
 await page.goto(base+'/panel.html');
 await page.locator('#profile').fill('नाम: Sample User');await page.locator('#scan').click();
 await page.locator('.value').waitFor();
 assert.equal(await page.locator('.value').inputValue(),'Sample User');
 assert.equal(await page.locator('.choice input').isChecked(),false);
 assert.equal(await page.locator('#apply').isDisabled(),true);
 await page.locator('.choice input').check();await page.locator('#confirm').check();await page.locator('#apply').click();
 await page.locator('#status').filter({hasText:'1 of 1 fields filled'}).waitFor();
 const png=Buffer.from(await page.evaluate(()=>{const c=document.createElement('canvas');c.width=550;c.height=180;const x=c.getContext('2d');x.fillStyle='white';x.fillRect(0,0,c.width,c.height);x.fillStyle='black';x.font='38px sans-serif';x.fillText('Name: SAMPLE USER',20,70);x.fillText('City: GORAKHPUR',20,130);return c.toDataURL('image/png').split(',')[1]}),'base64');
 await page.locator('#image').setInputFiles({name:'sample.png',mimeType:'image/png',buffer:png});
 await page.locator('#width').fill('200');await page.locator('#height').fill('230');await page.locator('#kb').fill('30');
 await page.locator('#image-confirm').check();await page.locator('#prepare').click();await page.locator('#download').waitFor({state:'visible'});
 assert.match(await page.locator('#image-status').textContent(),/200 × 230 px/);
 const bytes=await page.locator('#download').evaluate(async a=>(await(await fetch(a.href)).blob()).size);
 assert.ok(bytes<=30_000);
 await page.locator('#scan-photo').click();
 await page.locator('#photo-field').locator('option').filter({hasText:'Applicant photo'}).waitFor({state:'attached'});
 assert.equal(await page.locator('#attach-photo').isDisabled(),true);
 await page.locator('#photo-field').selectOption('0');
 assert.equal(await page.locator('#attach-photo').isDisabled(),true);
 await page.locator('#photo-confirm').check();await page.locator('#attach-photo').click();
 await page.locator('#photo-status').filter({hasText:'Upload/submission is not verified'}).waitFor();
 assert.equal(await page.locator('#attach-photo').isDisabled(),true);
 assert.equal(await page.locator('#download').isVisible(),true);
 await page.getByText('Advanced: crop exact source rectangle',{exact:true}).click();
 await page.locator('#crop-x').fill('10');await page.locator('#crop-y').fill('10');
 await page.locator('#crop-width').fill('300');await page.locator('#crop-height').fill('140');
 await page.locator('#prepare').click();await page.locator('#download').waitFor({state:'visible'});
 assert.match(await page.locator('#image-status').textContent(),/200 × 230 px/);
 await page.locator('#crop-width').fill('900');await page.locator('#prepare').click();
 await page.locator('#image-status').filter({hasText:'Image could not be prepared'}).waitFor();
 assert.equal(await page.locator('#download').isVisible(),false);
 await page.locator('#language').click();assert.equal(await page.locator('html').getAttribute('lang'),'hi');
 await page.locator('#language').click();
 if(await stat(path.join(root,'ocr/available.json')).catch(()=>null)){
  await page.getByText('Read an image locally (optional OCR)',{exact:true}).click();
  await page.locator('#ocr-file').setInputFiles({name:'sample.png',mimeType:'image/png',buffer:png});
  await page.locator('#ocr').click();
  await page.locator('#ocr-note').filter({hasText:'OCR text ready'}).waitFor({timeout:60000});
  assert.match(await page.locator('#profile').inputValue(),/SAMPLE USER/i);
  const hindiPng=Buffer.from((await readFile(new URL('./fixtures/hindi-profile.png.base64',import.meta.url),'utf8')).trim(),'base64');
  await page.locator('#ocr-lang').selectOption('hin');
  await page.locator('#ocr-file').setInputFiles({name:'synthetic-hindi.png',mimeType:'image/png',buffer:hindiPng});
  await page.locator('#ocr').click();
  await page.locator('#ocr-note').filter({hasText:'OCR text ready'}).waitFor({timeout:60000});
  assert.match((await page.locator('#profile').inputValue()).normalize('NFC'),/सीमा\s+वर्मा/);
  await page.locator('#scan').click();
  await page.locator('.value').waitFor();
  assert.equal((await page.locator('.value').inputValue()).normalize('NFC'),'सीमा वर्मा');
 }
 await page.locator('#clear').click();assert.equal(await page.locator('#profile').inputValue(),'');assert.equal(await page.locator('#download').isVisible(),false);
 assert.deepEqual(requests,[],'panel must not fetch external resources');
 console.log('Panel smoke PASS: review workflow, exact dimensions/bytes, bilingual UI, local OCR where bundled, clear session, no external network.');
}finally{await browser?.close();server.close()}
