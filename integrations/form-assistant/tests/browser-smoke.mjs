import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {chromium} from '@playwright/test';
import {pageTask} from '../page-task.js';

const html='<form id="sample"><label>Full Name<input id="name" required></label><label>City<input id="city"></label><label>State<select id="state"><option value="">Choose</option><option value="UP">Uttar Pradesh</option></select></label><label>Date of birth<input id="date" type="date"></label><label>Aadhaar<input id="aadhaar"></label><label>OTP<input autocomplete="one-time-code" id="otp"></label><label>Password<input type="password"></label><label>Existing<input value="existing"></label><label style="display:none">Hidden<input id="hidden"></label><fieldset disabled><label>Disabled<input id="disabled"></label></fieldset><iframe srcdoc="<label>Inner<input></label>"></iframe><button id="submit" type="submit">Submit</button></form><script>window.submitted=false;document.querySelector("form").onsubmit=e=>{e.preventDefault();window.submitted=true}</script>';
const server=createServer((req,res)=>{res.setHeader('Content-Type','text/html');res.end(html)});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
 const page=await browser.newPage();
 await page.goto('http://127.0.0.1:'+server.address().port);
 const run=(action,req)=>page.evaluate(({fn,action,req})=>{return (new Function('return ('+fn+')'))()(action,req)},{fn:pageTask.toString(),action,req});
 let scan=await run('scan',{token:'a'});
 assert.deepEqual(scan.fields.map(f=>f.label),['Full Name','City','State','Date of birth']);
 const changes=[{id:'0',value:'Sample User'},{id:'2',value:'UP'}];
 const filled=await run('apply',{token:'a',changes});
 assert.deepEqual(filled.results.map(r=>r.status),['filled','filled']);
 assert.equal(await page.locator('#name').inputValue(),'Sample User');
 assert.equal(await page.locator('#state').inputValue(),'UP');
 assert.equal(await page.locator('#city').inputValue(),'');
 assert.equal(await page.locator('#aadhaar').inputValue(),'');
 assert.equal(await page.locator('#otp').inputValue(),'');
 assert.equal(await page.evaluate(()=>window.submitted),false);
 assert.equal((await run('apply',{token:'a',changes})).ok,false,'scan is consumed');
 await page.reload();scan=await run('scan',{token:'b'});
 await page.locator('#name').evaluate(e=>e.replaceWith(e.cloneNode(true)));
 assert.equal((await run('apply',{token:'b',changes})).ok,false,'replaced node is stale');
 await page.reload();await run('scan',{token:'c'});
 assert.equal((await run('apply',{token:'c',changes:[{id:'0',value:'X'},{id:'3',value:'invalid-date'}]})).ok,false);
 assert.equal(await page.locator('#name').inputValue(),'','validation precedes any writes');
 await page.reload();await run('scan',{token:'d'});await page.locator('#name').fill('someone else');
 assert.equal((await run('apply',{token:'d',changes})).ok,false,'never overwrite changed fields');
 const photoFixture=async()=>{await page.reload();await page.locator('#sample').evaluate(form=>form.insertAdjacentHTML('beforeend',`
   <label>Applicant photo<input id="photo" type="file" accept="image/jpeg,image/png"></label>
   <label>Photo<input id="photo_multi" type="file" accept="image/*" multiple></label>
   <label>Photo<input id="photo_hidden" type="file" accept="image/*" hidden></label>
   <label>Signature photo<input id="signature_photo" type="file" accept="image/*"></label>
   <label>Photo<input id="medical_photo" type="file" accept="image/*"></label>
   <label>Photo<input name="id" type="file" accept="image/*"></label>
   <label>Photo<input name="governmentPhoto" type="file" accept="image/*"></label>
   <label>Photo<input name="photoId" type="file" accept="image/*"></label>
   <fieldset><legend>Identity documents</legend><label>Photo<input name="otherPhoto" type="file" accept="image/*"></label></fieldset>
   <label>Photo<input id="wrong_format" type="file" accept="image/webp"></label>
   <label>Photo<input id="any_format" type="file"></label>
 `));};
 await photoFixture();
 const base64=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=c.height=32;const ctx=c.getContext('2d');ctx.fillStyle='green';ctx.fillRect(0,0,32,32);return c.toDataURL('image/png').split(',')[1]});
 const payload={mime:'image/png',size:Buffer.from(base64,'base64').length,base64,id:'0'};
 let photos=await run('scan-photo',{mime:payload.mime,token:'photo-a'});
 assert.deepEqual(photos.fields.map(x=>x.label),['Applicant photo']);
 let attached=await run('attach-photo',{...payload,token:'photo-a'});
 assert.equal(attached.status,'attached',JSON.stringify(attached));
 assert.equal(await page.locator('#photo').evaluate(e=>e.files[0].type),'image/png');
 assert.equal(await page.locator('#photo').evaluate(e=>e.files[0].size),payload.size);
 assert.equal(await page.locator('#signature_photo').evaluate(e=>e.files.length),0);
 assert.equal(await page.evaluate(()=>window.submitted),false);
 assert.equal((await run('scan-photo',{mime:payload.mime,token:'already'})).fields.length,0,'never overwrite a filled attachment');
 assert.equal((await run('attach-photo',{...payload,token:'photo-a'})).ok,false,'photo scan consumed');
 await photoFixture();await run('scan-photo',{mime:payload.mime,token:'photo-b'});await page.locator('#photo').evaluate(e=>e.accept='image/webp');
 assert.equal((await run('attach-photo',{...payload,token:'photo-b'})).ok,false,'changed accept rejected');
 await photoFixture();await run('scan-photo',{mime:payload.mime,token:'photo-c'});await page.locator('#sample').evaluate(e=>e.action='https://foreign.test/upload');
 assert.equal((await run('attach-photo',{...payload,token:'photo-c'})).ok,false,'changed form destination rejected');
 await photoFixture();await run('scan-photo',{mime:payload.mime,token:'photo-d'});
 assert.equal((await run('attach-photo',{...payload,base64:'bm90IGFuIGltYWdl',size:12,token:'photo-d'})).ok,false,'nonimage bytes rejected');
 await photoFixture();await run('scan-photo',{mime:payload.mime,token:'photo-e'});await page.locator('#photo').evaluate(e=>{window.photoChange=0;e.addEventListener('input',()=>{e.form.action='/changed'});e.addEventListener('change',()=>window.photoChange++)});
 assert.equal((await run('attach-photo',{...payload,token:'photo-e'})).status,'changed-by-page');
 assert.equal(await page.evaluate(()=>window.photoChange),0,'changed form during input prevents subsequent change event');
 console.log('Browser smoke PASS: scan, supported fields, exclusion, one-shot, stale nodes, validation, no submit.');
}finally{await browser?.close();server.close()}
