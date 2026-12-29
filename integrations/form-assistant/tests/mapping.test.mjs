import assert from 'node:assert/strict';
import {test} from 'node:test';
import {normalize,parseProfile,propose} from '../mapping.js';
const f={label:'Full Name',name:'applicantName',type:'text',options:[],maxLength:100};
test('English and Hindi labels map exactly without model inference',()=>{
  assert.equal(propose(f,parseProfile('नाम: सीमा वर्मा')).value,'सीमा वर्मा');
  assert.equal(propose(f,parseProfile('Full Name: A. Example')).match,'exact');
  assert.equal(normalize('  जन्म तिथि:'),'जन्म तिथि');
});
test('repeated conflicting values and unsupported guesses are rejected',()=>{
  assert.equal(propose(f,parseProfile('name: One\nनाम: Two')),null);
  assert.equal(propose(f,parseProfile('Applicant: One')),null);
});
test('date must be ISO and option match must be unique',()=>{
  assert.equal(propose({...f,label:'Date of birth',name:'dob',type:'date'},parseProfile('DOB: 15/01/2000')),null);
  const state={...f,label:'State',name:'state',type:'select-one',options:[{label:'Uttar Pradesh',value:'UP'}]};
  assert.equal(propose(state,parseProfile('राज्य: Uttar Pradesh')).value,'UP');
  assert.equal(propose({...state,options:[...state.options,{label:'UP',value:'UP2'}]},parseProfile('state: UP')),null);
});
test('conservative OCR label/value layouts and camelCase fields work without a model',()=>{
  const data=parseProfile('Full Name\nA. Example\nजिला  गोरखपुर\nDate of birth\n2000-01-15\nPAN: PRIVATE\nCity\nState\nUttar Pradesh');
  assert.equal(propose(f,data).value,'A. Example');
  assert.equal(propose({...f,label:'District',name:'district'},data).value,'गोरखपुर');
  assert.equal(propose({...f,label:'',name:'dateOfBirth',type:'date'},data).value,'2000-01-15');
  assert.equal(propose({...f,label:'City',name:'city'},data),null);
  assert.equal(data.some(item=>item.key==='PAN'),false);
});
