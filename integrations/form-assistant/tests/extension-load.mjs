// Runs with full Chromium (not a headless shell lacking extension support).
import {chromium} from '@playwright/test';
import {mkdtemp,rm} from 'node:fs/promises';
import assert from 'node:assert/strict';
import path from 'node:path';
import os from 'node:os';
const extension=path.resolve('integrations/form-assistant/dist');
const profile=await mkdtemp(path.join(os.tmpdir(),'toolvines-extension-test-'));
let context;
try{
 context=await chromium.launchPersistentContext(profile,{
   headless:true,channel:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?undefined:'chromium',
   executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
   args:['--disable-extensions-except='+extension,'--load-extension='+extension]
 });
 const serviceWorker=context.serviceWorkers()[0]??await context.waitForEvent('serviceworker',{timeout:15000});
 const id=new URL(serviceWorker.url()).host;
 const manifest=await serviceWorker.evaluate(()=>chrome.runtime.getManifest());
 assert.equal(manifest.manifest_version,3);
 assert.deepEqual([...manifest.permissions].sort(),['activeTab','scripting','sidePanel']);
 assert.equal(manifest.host_permissions,undefined);
 const page=await context.newPage();
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.goto('chrome-extension://'+id+'/panel.html');
 await page.locator('#profile').fill('City: Sample City');
 await page.locator('#language').click();
 assert.equal(await page.locator('html').getAttribute('lang'),'hi');
 await page.locator('#clear').click();
 assert.equal(await page.locator('#profile').inputValue(),'');
 assert.deepEqual(errors,[]);
 console.log('Extension load PASS: manifest permissions, background worker, real panel UI.');
}finally{await context?.close();await rm(profile,{recursive:true,force:true})}
