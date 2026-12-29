import assert from 'node:assert/strict';
import {test} from 'node:test';
import {JSDOM} from 'jsdom';
import {pageTask} from '../page-task.js';
const html='<form><label>Full Name<input id="name" required></label><label>City<input id="city"></label><label>State<select id="state"><option value="">Choose</option><option value="UP">Uttar Pradesh</option></select></label><label>Date of birth<input id="date" type="date"></label><label>Aadhaar<input id="aadhaar"></label><label>OTP<input autocomplete="one-time-code" id="otp"></label><label>Password<input type="password"></label><label>Existing<input value="existing"></label><label style="display:none">Hidden<input id="hidden"></label><fieldset disabled><label>Disabled<input id="disabled"></label></fieldset><button id="submit" type="submit">Submit</button></form>';
function mock(){
 const dom=new JSDOM(html,{url:'https://example.test/',runScripts:'outside-only'});
 const w=dom.window;
 // jsdom has no layout engine. Supply geometry for visible nodes; CSS/disabled checks still run.
 w.HTMLElement.prototype.getClientRects=function(){return [{}]};
 w.HTMLElement.prototype.getBoundingClientRect=function(){return {width:50,height:20}};
 // jsdom does not expose computed default opacity; simulate browser default.
 const css=w.getComputedStyle.bind(w);
 w.getComputedStyle=function(el){const style=css(el);return {display:style.display,visibility:style.visibility,opacity:style.opacity||'1',contentVisibility:style.contentVisibility}};
 const run=w.eval('('+pageTask.toString()+')');
 return {dom,w,run};
}
test('scan and selected apply omit restricted, hidden, filled, disabled and unselected fields',()=>{
 const {dom,w,run}=mock();
 try{
 let submitted=false;w.document.querySelector('form').addEventListener('submit',e=>{e.preventDefault();submitted=true});
 const scan=run('scan',{token:'a'});
 assert.deepEqual(Array.from(scan.fields,f=>f.label),['Full Name','City','State','Date of birth']);
 const r=run('apply',{token:'a',changes:[{id:'0',value:'Test User'},{id:'2',value:'UP'}]});
 assert.deepEqual(Array.from(r.results,x=>x.status),['filled','filled']);
 assert.equal(w.document.querySelector('#name').value,'Test User');
 assert.equal(w.document.querySelector('#state').value,'UP');
 assert.equal(w.document.querySelector('#city').value,'');
 assert.equal(w.document.querySelector('#aadhaar').value,'');
 assert.equal(submitted,false);
 assert.equal(run('apply',{token:'a',changes:[]}).ok,false);
 }finally{dom.window.close()}
});
test('stale field, wrong token, invalid and duplicate changes fail before any fill',()=>{
 const {dom,w,run}=mock();
 try{
 run('scan',{token:'a'});w.document.querySelector('#name').replaceWith(w.document.querySelector('#name').cloneNode(true));
 assert.equal(run('apply',{token:'a',changes:[{id:'0',value:'X'}]}).ok,false);
 for(const [token,changes] of [['b',[{id:'0',value:'X'},{id:'3',value:'invalid-date'}]],['c',[{id:'0',value:'X'},{id:'0',value:'Y'}]],['d',[{id:'0',value:'X'},{id:'2',value:'unknown'}]]]){
 run('scan',{token});assert.equal(run('apply',{token,changes}).ok,false);assert.equal(w.document.querySelector('#name').value,'');
 }
 run('scan',{token:'e'});assert.equal(run('apply',{token:'wrong',changes:[{id:'0',value:'X'}]}).ok,false);
 }finally{dom.window.close()}
});

test('form owner identity and action/method/target are bound, including associated external controls',()=>{
 const {dom,w,run}=mock();
 try{
  const d=w.document,form=d.querySelector('form');
  form.id='owned';
  const external=d.createElement('input');external.id='external';external.name='city';external.setAttribute('form','owned');d.body.append(external);
  const other=d.createElement('form');other.id='other';d.body.append(other);
  let s=run('scan',{token:'a'}), ext=Array.from(s.fields).find(f=>f.label==='city');
  assert.ok(ext,'form attribute association discovered');
  form.action='https://foreign.test/collect';
  assert.equal(run('apply',{token:'a',changes:[{id:ext.id,value:'Sample'}]}).ok,false);
  s=run('scan',{token:'b'});assert.equal(s.fields.length,0,'cross-origin associated controls excluded');
  form.action='/first';
  s=run('scan',{token:'c'});form.action='/second';
  assert.equal(run('apply',{token:'c',changes:[{id:'0',value:'X'}]}).ok,false);
  run('scan',{token:'d'});form.target='_blank';
  assert.equal(run('apply',{token:'d',changes:[{id:'0',value:'X'}]}).ok,false);
  form.target='_self';run('scan',{token:'e'});form.method='post';
  assert.equal(run('apply',{token:'e',changes:[{id:'0',value:'X'}]}).ok,false);
  s=run('scan',{token:'f'});ext=Array.from(s.fields).find(f=>f.label==='city');external.setAttribute('form','other');
  assert.equal(run('apply',{token:'f',changes:[{id:ext.id,value:'Sample'}]}).ok,false);
  assert.equal(external.value,'');
  form.method='get';other.action=form.action;other.target=form.target;
  s=run('scan',{token:'g'});const name=d.querySelector('#name');other.append(name);
  assert.equal(run('apply',{token:'g',changes:[{id:'0',value:'X'}]}).ok,false,'same node moved to a different owner');
  assert.equal(name.value,'');
 }finally{dom.window.close()}
});
test('input handler changes form destination: no change event, other values not filled',()=>{
 const {dom,w,run}=mock();
 try{
  const form=w.document.querySelector('form'),name=w.document.querySelector('#name');let change=0;
  name.addEventListener('input',()=>{form.action='https://foreign.test/collect'});
  name.addEventListener('change',()=>change++);
  run('scan',{token:'a'});const result=run('apply',{token:'a',changes:[{id:'0',value:'X'},{id:'1',value:'Y'}]});
  assert.deepEqual(Array.from(result.results,r=>r.status),['changed-by-page','skipped']);
  assert.equal(change,0);assert.equal(w.document.querySelector('#city').value,'');
 }finally{dom.window.close()}
});
test('clearly labeled postal PIN is allowed, authentication PIN and driver/voter identifiers are not',()=>{
 const {dom,w,run}=mock();
 try{
  w.document.querySelector('form').insertAdjacentHTML('beforeend','<label>PIN Code<input id="pincode"></label><label>ATM PIN<input id="atmPin"></label><label>Driving Licence<input id="dl"></label><label>Voter ID<input id="voterId"></label>');
  const s=run('scan',{token:'a'});
  assert.ok(Array.from(s.fields).some(f=>f.label==='PIN Code'));
  assert.ok(!Array.from(s.fields).some(f=>['ATM PIN','Driving Licence','Voter ID'].includes(f.label)));
 }finally{dom.window.close()}
});
test('unsecured remote HTTP pages are excluded; loopback development remains available',()=>{
 const {dom,run}=mock();
 try {
  dom.reconfigure({url:'http://example.test/form'});
  assert.equal(run('scan',{token:'a'}).ok,false);
  assert.equal(run('scan-photo',{token:'a',mime:'image/png'}).ok,false);
  dom.reconfigure({url:'http://127.0.0.1/form'});
  assert.equal(run('scan',{token:'b'}).ok,true);
 } finally {dom.window.close();}
});
test('submit-button overrides to another origin, window or method exclude the form',()=>{
 const {dom,w,run}=mock();
 try{
  const submit=w.document.querySelector('#submit');
  assert.ok(run('scan',{token:'a'}).fields.length>0,'baseline form is offered');
  submit.setAttribute('formaction','/same-origin-save');
  assert.ok(run('scan',{token:'b'}).fields.length>0,'same-origin formaction is allowed');
  submit.setAttribute('formaction','https://foreign.test/collect');
  assert.equal(run('scan',{token:'c'}).fields.length,0,'foreign formaction excluded');
  submit.removeAttribute('formaction');submit.setAttribute('formtarget','_blank');
  assert.equal(run('scan',{token:'d'}).fields.length,0,'new-window formtarget excluded');
  submit.removeAttribute('formtarget');run('scan',{token:'e'});
  submit.setAttribute('formmethod','dialog');
  assert.equal(run('apply',{token:'e',changes:[{id:'0',value:'X'}]}).ok,false,'override added after scan blocks the fill');
 }finally{dom.window.close()}
});
