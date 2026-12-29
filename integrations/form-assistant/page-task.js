// Exported function is self-contained: chrome.scripting serializes its body.
export function pageTask(action, request) {
  const key = '__toolvines_form_assistant_snapshot_v1';
  const normalize = (s) => String(s ?? '').normalize('NFKC').replace(/([a-z0-9])([A-Z])/g,'$1 $2').toLowerCase().trim().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ');
  const supported = new Set(['text', 'email', 'tel', 'date', 'number', 'textarea', 'select-one']);
  const blocked = /(?:pass(?:word|code|port)?|otp|one.?time|captcha|aadhaa?r|aadhar|uidai|social.?security|ssn|national.?id|government.?id|\bpan\b|pan.?card|pan.?number|pan.?no|tax.?id|voter.?id|ration.?card|driv(?:er|ing).?licen[cs]e|identity.?number|identity.?card|identity.?document|government.?identifier|id.?number|\bifsc\b|\biban\b|\bswift\b|bank|account|routing|credit.?card|debit.?card|card.?number|\bcvv\b|\bcvc\b|upi|\bpin\b|security.?pin|transaction.?pin|atm.?pin|verification.?code|security.?code|secret|login|sign.?in|username|caste|religion|ethnicity|biometric|medical|health|disability|criminal|आधार|पैन|मतदाता|राशन\s*कार्ड|ड्राइविंग\s*लाइसेंस|पासवर्ड|ओटीपी|कैप्चा|बैंक|खाता|जाति|धर्म|स्वास्थ्य|बीमारी|पासपोर्ट|पिन\s*कोड)/iu;
  function labelFor(el) {
    const label = [...(el.labels ?? [])].map(x => { const copy=x.cloneNode(true); copy.querySelectorAll('input,select,textarea,button').forEach(c=>c.remove()); return copy.textContent; }).join(' ');
    const referenced = (el.getAttribute('aria-labelledby') ?? '').split(/\s+/).filter(Boolean)
      .map(id => document.getElementById(id)?.textContent ?? '').join(' ');
    return String(label || el.getAttribute('aria-label') || referenced || el.placeholder || el.name || el.id || '').trim().slice(0, 160);
  }
  function formContext(el) {
    const form=el.form;
    if (!form) return {form:null, action:null, method:null, target:null, enctype:null};
    if (!form.isConnected) return null;
    try {
      const destination=new URL(Object.getOwnPropertyDescriptor(HTMLFormElement.prototype,'action').get.call(form)||location.href, document.baseURI);
      const target=(form.getAttribute('target')||document.querySelector('base[target]')?.getAttribute('target')||'_self').trim().toLowerCase();
      const method=(form.getAttribute('method')||'get').trim().toLowerCase();
      if (destination.origin!==location.origin || !/^https?:$/.test(destination.protocol) || destination.username || destination.password || !['_self',''].includes(target) || !['get','post'].includes(method)) return null;
      // Submit buttons can override the form's own destination, target and method.
      for (const submitter of form.elements) {
        if (!['submit','image'].includes(submitter.type) || !['BUTTON','INPUT'].includes(submitter.tagName)) continue;
        if (submitter.hasAttribute('formaction')) {
          const override=new URL(submitter.getAttribute('formaction')||location.href, document.baseURI);
          if (override.origin!==location.origin || !/^https?:$/.test(override.protocol) || override.username || override.password) return null;
        }
        if (submitter.hasAttribute('formtarget') && !['_self',''].includes(submitter.getAttribute('formtarget').trim().toLowerCase())) return null;
        if (submitter.hasAttribute('formmethod') && !['get','post'].includes(submitter.getAttribute('formmethod').trim().toLowerCase())) return null;
      }
      return {form,action:destination.href,method,target,enctype:Object.getOwnPropertyDescriptor(HTMLFormElement.prototype,'enctype').get.call(form)};
    } catch {return null;}
  }
  function visible(el) {
    if (el.disabled || el.readOnly || el.matches(':disabled') || el.closest('[inert], [hidden], [aria-hidden="true"]')) return false;
    if (!el.isConnected || el.getClientRects().length === 0 || el.getBoundingClientRect().width < 3 || el.getBoundingClientRect().height < 3) return false;
    if (typeof el.checkVisibility === 'function' && !el.checkVisibility({opacityProperty:true,visibilityProperty:true,contentVisibilityAuto:true})) return false;
    for (let node = el; node && node.nodeType === 1; node = node.parentElement) {
      const css = getComputedStyle(node);
      if (css.visibility !== 'visible' || css.display === 'none' || Number(css.opacity) === 0 || css.contentVisibility === 'hidden') return false;
    }
    return true;
  }
  function contextHints(el) {
    const fieldset = el.closest('fieldset');
    const section = el.closest('section,[role="group"],[role="region"]');
    const legend = fieldset?.querySelector(':scope > legend')?.textContent ?? '';
    const referenced = (section?.getAttribute('aria-labelledby') ?? '').split(/\s+/).filter(Boolean).map(id=>document.getElementById(id)?.textContent ?? '').join(' ');
    return [legend, fieldset?.getAttribute('aria-label'), section?.getAttribute('aria-label'), referenced].map(value=>String(value??'').slice(0,160)).join(' ');
  }
  function photoField(el,mime) {
    const owner=formContext(el);
    if(!owner || el.tagName!=='INPUT'||el.type!=='file'||el.multiple||el.hasAttribute('webkitdirectory')||!visible(el))return null;
    if(!el.labels?.length&&!el.getAttribute('aria-label')&&!el.getAttribute('aria-labelledby'))return null;
    const label=labelFor(el);
    const ordinary=/^(?:(?:upload|choose|select|attach)\s+)?(?:(?:applicant|profile|personal|recent|your)\s+)?(?:photo|photograph|portrait)(?:\s*\*)?$|^(?:आवेदक\s*(?:का|की)?\s*|अपना\s*|प्रोफ़ाइल\s*)?(?:फोटो|फ़ोटो|तस्वीर)(?:\s*(?:अपलोड|चुनें))?\s*\*?$/iu;
    const hints=normalize([label,el.name,el.id,owner.form?.id,owner.form?.name,owner.action,contextHints(el)].join(' '));
    const extraBlocked=/(?:\bid\b|id(?:photo|image|card|proof|document)|government|official|visa|identit|signature|signatur|sign.?image|document|certificat|proof|passport|licen[cs]e|fingerprint|face.?match|kyc|scan|stamp|selfie.?verification|हस्ताक्षर|दस्तावेज|प्रमाण|पहचान|अंगूठा)/iu;
    if(!ordinary.test(normalize(label))||blocked.test(hints)||extraBlocked.test(hints))return null;
    const accepts=(el.getAttribute('accept')||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean);
    if(!['image/jpeg','image/png','image/webp'].includes(mime)||(!accepts.includes(mime)&&!accepts.includes('image/*')))return null;
    return {label,name:el.name,id:el.id,accept:accepts,required:el.required,empty:el.files?.length===0,destination:owner.action,method:owner.method,target:owner.target,enctype:owner.enctype};
  }
  function field(el) {
    const owner=formContext(el);
    if (!owner) return null;
    const type = el.tagName === 'TEXTAREA' ? 'textarea' : el.tagName === 'SELECT' ? el.type : el.type;
    if (!supported.has(type) || !visible(el)) return null;
    const label = labelFor(el);
    const hints = [label, el.name, el.id, el.getAttribute('autocomplete'), el.placeholder, owner.form?.getAttribute('action'), owner.form?.id, owner.form?.name, contextHints(el)].join(' ');
    const postal=/^(?:postal code|zip code|pin code|pincode|डाक कोड|पिन कोड|पिनकोड)$/iu.test(normalize(label));
    const safeHints=postal?normalize(hints).replace(/\bpincode\b|\bpin code\b|\bpin\b|पिन\s*कोड/g,'postal code'):normalize(hints);
    if (!label || blocked.test(safeHints) || /(?:^|\s)(?:cc-[\w-]+|current-password|new-password|one-time-code|username)(?:\s|$)/i.test(hints)) return null;
    if (type === 'select-one' && el.options.length > 200) return null;
    const options = type === 'select-one' ? [...el.options].filter(o => !o.disabled && !o.closest('optgroup[disabled]') && o.value !== '').map(o => ({label: o.textContent.trim().slice(0,160), value:o.value})) : [];
    if (options.some(o => o.value.length > 300)) return null;
    const empty = el.value === '' || (type === 'select-one' && el.selectedIndex < 0);
    return {label,type,name:el.name.slice(0,120), options, required:el.required, empty,
      maxLength: ['input','textarea'].includes(el.tagName.toLowerCase()) && el.maxLength >= 0 ? el.maxLength : 2000,
      min:el.getAttribute('min'),max:el.getAttribute('max'),pattern:el.getAttribute('pattern'),
      destination:owner.action,method:owner.method,target:owner.target,enctype:owner.enctype};
  }
  const loopback = ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  if (window !== window.top || !(location.protocol === 'https:' || (location.protocol === 'http:' && loopback))) return {ok:false,error:'unsupported-page'};
  const photoKey=key+'_photo';
  if(action==='scan-photo'){
    delete globalThis[photoKey];
    const fields=[],nodes=[];
    for(const el of document.querySelectorAll('input[type=file]')){
      const meta=photoField(el,request.mime);
      if(!meta||!meta.empty)continue;
      if(fields.length>=30)return {ok:false,error:'too-many-photo-fields'};
      const id=String(fields.length);
      nodes.push({id,el,form:el.form,signature:JSON.stringify(meta)});
      fields.push({id,label:meta.label,required:meta.required});
    }
    const unambiguous=fields.filter(field=>fields.filter(other=>normalize(other.label)===normalize(field.label)).length===1);
    globalThis[photoKey]={token:request.token,url:location.href,mime:request.mime,nodes:nodes.filter(node=>unambiguous.some(field=>field.id===node.id)),created:Date.now()};
    return {ok:true,url:location.origin,fields:unambiguous};
  }
  if(action==='attach-photo'){
    const snapshot=globalThis[photoKey];
    delete globalThis[photoKey];
    return (async ()=>{
      const limit=2*1024*1024;
      if(!snapshot||snapshot.token!==request.token||snapshot.url!==location.href||snapshot.mime!==request.mime||Date.now()-snapshot.created>10*60_000)return {ok:false,error:'stale-scan'};
      const item=snapshot.nodes.find(n=>n.id===request.id);
      function valid(empty,attached){
        const meta=item&&photoField(item.el,request.mime);
        return !!(snapshot.url===location.href && meta && item.el.form===item.form && meta.empty===empty && JSON.stringify({...meta,empty:true})===item.signature && (empty || item.el.files.length===1&&item.el.files[0]===attached));
      }
      if(!valid(true)||typeof request.base64!=='string'||request.base64.length>Math.ceil(limit/3)*4||!Number.isInteger(request.size)||request.size<1||request.size>limit)return {ok:false,error:'invalid-photo'};
      try{
        const raw=atob(request.base64);
        if(raw.length!==request.size||raw.length>limit||btoa(raw)!==request.base64)return {ok:false,error:'invalid-photo'};
        const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));
        const ascii=(at,text)=>Array.from(text).every((char,i)=>bytes[at+i]===char.charCodeAt(0));
        const png=bytes.length>32&&bytes[0]===137&&ascii(1,'PNG')&&bytes[4]===13&&bytes[5]===10&&bytes[6]===26&&bytes[7]===10&&ascii(12,'IHDR');
        const jpeg=bytes.length>13&&bytes[0]===255&&bytes[1]===216&&bytes.at(-2)===255&&bytes.at(-1)===217;
        const webp=bytes.length>=20&&ascii(0,'RIFF')&&ascii(8,'WEBP')&&new DataView(bytes.buffer).getUint32(4,true)===bytes.length-8;
        if(!(request.mime==='image/png'&&png||request.mime==='image/jpeg'&&jpeg||request.mime==='image/webp'&&webp))return {ok:false,error:'invalid-photo'};
        const ext={'image/png':'png','image/jpeg':'jpg','image/webp':'webp'}[request.mime];
        const file=new File([bytes],'toolvines-photo.'+ext,{type:request.mime});
        // Decode actual bytes; then revalidate after async browser decoding.
        const bitmap=await createImageBitmap(file);
        const dimsOk=bitmap.width>0&&bitmap.height>0&&bitmap.width<=8192&&bitmap.height<=8192&&bitmap.width*bitmap.height<=16_000_000;
        bitmap.close();
        if(!dimsOk||!valid(true))return {ok:false,error:'stale-or-invalid-photo'};
        const transfer=new DataTransfer();transfer.items.add(file);
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'files').set.call(item.el,transfer.files);
        const attached=item.el.files?.[0];
        if(!attached||item.el.files.length!==1||attached!==file||attached.type!==request.mime||attached.size!==request.size||!valid(false,attached))return {ok:false,error:'attachment-not-retained'};
        item.el.dispatchEvent(new Event('input',{bubbles:true}));
        if(!valid(false,attached))return {ok:true,status:'changed-by-page'};
        item.el.dispatchEvent(new Event('change',{bubbles:true}));
        return {ok:true,status:valid(false,attached)?'attached':'changed-by-page'};
      }catch{return {ok:false,error:'attachment-unsupported'};}
    })();
  }
  if (action === 'scan') {
    delete globalThis[key];
    const fields = [], nodes = [];
    for (const el of document.querySelectorAll('input,textarea,select')) {
      const meta = field(el);
      if (!meta || !meta.empty) continue;
      if (fields.length >= 100) break;
      const id = String(fields.length);
      nodes.push({id,el,form:el.form,signature: JSON.stringify(meta)});
      const {destination,method,target,enctype,...publicMeta}=meta;
      fields.push({id,...publicMeta});
    }
    globalThis[key] = {token:request.token,url:location.href,nodes,created:Date.now()};
    return {ok:true,url:location.origin,fields};
  }
  if (action !== 'apply') return {ok:false,error:'unsupported-action'};
  const snapshot = globalThis[key];
  delete globalThis[key]; // one-shot even on failure; require a fresh review
  if (!snapshot || snapshot.token !== request.token || snapshot.url !== location.href || Date.now() - snapshot.created > 10 * 60_000)
    return {ok:false,error:'stale-scan'};
  if (!Array.isArray(request.changes) || request.changes.length > 100) return {ok:false,error:'invalid-scan'};
  const seen = new Set(), items = [];
  for (const change of request.changes) {
    if (!change || typeof change.id !== 'string' || typeof change.value !== 'string' || !change.value.trim() || change.value.length > 2000 || seen.has(change.id))
      return {ok:false,error:'invalid-change'};
    seen.add(change.id);
    const item = snapshot.nodes.find(n => n.id === change.id), meta = item && field(item.el);
    if (!meta || item.el.form!==item.form || !meta.empty || JSON.stringify(meta) !== item.signature || change.value.length > meta.maxLength) return {ok:false,error:'stale-field'};
    if (meta.type === 'select-one' && !meta.options.some(o => o.value === change.value)) return {ok:false,error:'unsupported-option'};
    // Validate through an unattached clone to avoid changing the live form during preflight.
    const clone = item.el.cloneNode(true);
    clone.value = change.value;
    if (clone.value !== change.value || !clone.validity.valid) return {ok:false,error:'invalid-field'};
    items.push({item,change});
  }
  const results = [];
  for (const {item,change} of items) {
    const meta = field(item.el);
    if (snapshot.url !== location.href || !meta || item.el.form!==item.form || !meta.empty || JSON.stringify(meta) !== item.signature) {
      results.push({id:change.id,status:'skipped'});continue;
    }
    try {
      const proto = item.el.tagName === 'SELECT' ? HTMLSelectElement.prototype : item.el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto,'value').set.call(item.el,change.value);
      item.el.dispatchEvent(new Event('input',{bubbles:true}));
      const afterInput=field(item.el);
      if (location.href!==snapshot.url || item.el.form!==item.form || !afterInput || JSON.stringify({...afterInput,empty:true})!==item.signature || item.el.value!==change.value) {
        results.push({id:change.id,status:'changed-by-page'});continue;
      }
      item.el.dispatchEvent(new Event('change',{bubbles:true}));
      const afterChange=field(item.el);
      results.push({id:change.id,status:location.href===snapshot.url && item.el.form===item.form && afterChange && JSON.stringify({...afterChange,empty:true})===item.signature && item.el.value===change.value ? 'filled' : 'changed-by-page'});
    } catch {results.push({id:change.id,status:'skipped'});}
  }
  return {ok:true,results};
}
