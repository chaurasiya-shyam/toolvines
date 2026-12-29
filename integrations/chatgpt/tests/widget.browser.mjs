import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{}),args:['--no-sandbox']});
try{
  const page=await browser.newPage({acceptDownloads:true});
  const requests=[];
  page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
  await page.setContent(await readFile(new URL('../dist/widget.html',import.meta.url),'utf8'));
  assert.equal(await page.locator('#file').isDisabled(),true);
  await page.evaluate(()=>{window.openai={toolOutput:{recipe:{operation:'prepare_photo',format:'jpeg',quality:.92,width:200,height:230,fit:'contain',maxBytes:30000}}};window.dispatchEvent(new Event('openai:set_globals'));});
  assert.equal(await page.locator('#width').inputValue(),'200');
  await page.locator('#consent').check();
  const input=await sharp({create:{width:500,height:400,channels:3,background:'#55aaff'}}).png().toBuffer();
  await page.locator('#file').setInputFiles({name:'synthetic.png',mimeType:'image/png',buffer:input});
  await page.getByText('Image ready.').waitFor({state:'visible'});
  await page.locator('#process').click();
  await page.getByText('Processing complete.').waitFor({state:'visible'});
  assert.match(await page.locator('#afterInfo').textContent(),/200 × 230 px/);
  const event=page.waitForEvent('download');await page.locator('#download').click();const download=await event;
  const result=await readFile(await download.path());
  const meta=await sharp(result).metadata();
  assert.equal(meta.width,200);assert.equal(meta.height,230);assert.equal(meta.format,'jpeg');assert.ok(result.length<=30000);
  await page.locator('#format').selectOption('png');
  await page.locator('#bytes').fill('100');
  await page.locator('#process').click();
  await page.locator('#status.error').waitFor({state:'visible'});
  assert.equal(await page.locator('#result').isHidden(),true);
  await page.locator('#consent').uncheck();
  assert.equal(await page.locator('#previews').isHidden(),true);
  assert.equal(await page.locator('#file').isDisabled(),true);
  assert.deepEqual(requests,[]);
  console.log('Browser widget: consent gate, host recipe, local source, exact output/download, impossible target failure, revoke/clear, zero HTTP requests passed.');
} finally{await browser.close();}
