/** Real browser isolation test using the actual React gate and script-session module.
 * A local MutationObserver stands in for a consented third-party replay script.
 * No real third-party network requests or publisher configuration.
 */
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { build } from 'esbuild';
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';

const cwd = process.cwd();
const entry = `
import React, {useEffect, useLayoutEffect, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {SensitiveWorkspaceGate} from './components/analytics/SensitiveWorkspaceGate';
import {markOptionalScriptStarted} from './lib/optional-script-session';
import {saveConsent} from './lib/consent';
function App() {
  const [path,setPath] = useState(location.pathname);
  const isPublic = path === '/';
  useLayoutEffect(()=>{
    if (!isPublic || JSON.parse(localStorage.getItem('tv_consent_v1') || '{}').ads !== true) return;
    markOptionalScriptStarted();
    const observer = new MutationObserver(()=>{
      if(document.querySelector('[data-private-document]')) sessionStorage.setItem('replay-saw-private','1');
    });
    observer.observe(document.body,{childList:true,subtree:true});
    sessionStorage.setItem('replay-active','1');
  },[]);
  useEffect(()=>{
    const onpop = ()=>setPath(location.pathname);
    window.addEventListener('popstate',onpop);
    return ()=>window.removeEventListener('popstate',onpop);
  },[]);
  const open = (route)=>{
    history.pushState({},'',route);
    window.dispatchEvent(new Event('popstate'));
  };
  return <SensitiveWorkspaceGate>{isPublic
    ? <><button onClick={()=>open('/tools/pdf-merger')}>PDF</button><button onClick={()=>open('/hi')}>Hindi</button><button onClick={()=>open('/local-work')}>Local</button><button onClick={()=>saveConsent({analytics:false,ads:false})}>Reject</button></>
    : <input aria-label="Private document" data-private-document defaultValue="synthetic-private"/>}</SensitiveWorkspaceGate>;
}
createRoot(document.getElementById('root')).render(<App/>);
`;
const output = await build({
  bundle:true, write:false, platform:'browser', format:'iife',
  jsx:'automatic', define:{'process.env.NODE_ENV':'"production"'},
  stdin:{contents:entry,loader:'tsx',resolveDir:cwd},
  plugins:[{name:'test-navigation',setup(builder){
    builder.onResolve({filter:/^next\/navigation$/},()=>({path:'navigation',namespace:'test-nav'}));
    builder.onLoad({filter:/.*/,namespace:'test-nav'},()=>({loader:'js',resolveDir:cwd,contents:`
      import {useSyncExternalStore} from 'react';
      const subscribe = fn=>{window.addEventListener('popstate',fn);return()=>window.removeEventListener('popstate',fn)};
      export const usePathname=()=>useSyncExternalStore(subscribe,()=>location.pathname,()=>'/');
    `}));
    builder.onResolve({filter:/^@\//},args=>({path:resolve(cwd,args.path.slice(2))+(args.path.endsWith('SensitiveWorkspaceGate')?'.tsx':'.ts')}));
  }}],
});
const bundle=output.outputFiles[0].text;
const server=createServer((req,res)=>{
  if(req.url==='/gate.js'){res.setHeader('Content-Type','application/javascript');res.end(bundle);return;}
  res.setHeader('Content-Type','text/html');res.end('<!doctype html><div id="root"></div><script src="/gate.js"></script>');
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
  const base=`http://127.0.0.1:${server.address().port}`;
  for(const [label,route] of [['PDF','/tools/pdf-merger'],['Hindi','/hi'],['Local','/local-work']]){
    const context=await browser.newContext();
    const page=await context.newPage();
    await page.addInitScript(()=>{
      if (!localStorage.getItem('tv_consent_v1')) localStorage.setItem('tv_consent_v1',JSON.stringify({analytics:true,ads:true}));
    });
    await page.goto(base);
    await page.waitForFunction(()=>sessionStorage.getItem('replay-active')==='1');
    const navigation=page.waitForNavigation({waitUntil:'load'});
    await page.getByRole('button',{name:label}).click();
    await navigation;
    assert.equal(new URL(page.url()).pathname,route);
    await page.getByRole('textbox',{name:'Private document'}).waitFor();
    assert.equal(await page.evaluate(()=>sessionStorage.getItem('replay-saw-private')),null);
    await context.close();
  }
  const context=await browser.newContext();
  const page=await context.newPage();
  await page.addInitScript(()=>{if(!localStorage.getItem('tv_consent_v1'))localStorage.setItem('tv_consent_v1',JSON.stringify({analytics:true,ads:true}));});
  await page.goto(base);
  await page.waitForFunction(()=>sessionStorage.getItem('replay-active')==='1');
  const reload=page.waitForNavigation({waitUntil:'load'});
  await page.getByRole('button',{name:'Reject'}).click();
  await reload;
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('tv_consent_v1'))),{analytics:false,ads:false});
  await context.close();
  console.log('Real-browser public-to-private PDF/Hindi/local-work document isolation and consent withdrawal PASS (synthetic replay observer).');
} finally {
  await browser?.close(); await new Promise(resolve=>server.close(resolve));
}
