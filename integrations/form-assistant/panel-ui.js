import {pageTask} from './page-task.js';
import {parseProfile,propose} from './mapping.js';
import {prepareImage,inspectImage} from '../../lib/image-processing/browser.ts';

const $=id=>document.getElementById(id);
let preparedBlob=null,photoScan=null,photoEpoch=0,photoBusy=false;
let hindi=false, scan=null, outputURL=null, imageVersion=0, epoch=0, busy=false, ocrWorker=null, imageAbort=null;
const tr=(en,hi)=>hindi?hi:en;
function status(text){$('status').textContent=text}
function imageStatus(text){$('image-status').textContent=text}
function safeText(tag,text,cls){const node=document.createElement(tag);node.textContent=text;if(cls)node.className=cls;return node}
function updatePhoto(){
  const eligible=preparedBlob&&preparedBlob.size<=2*1024*1024;
  $('attachment-section').hidden=!eligible;
  $('scan-photo').disabled=!eligible||photoBusy;
  $('photo-field').disabled=!photoScan||photoBusy;
  $('photo-confirm').disabled=!photoScan||photoBusy||!$('photo-field').value;
  $('attach-photo').disabled=!eligible||photoBusy||!photoScan||!$('photo-field').value||!$('photo-confirm').checked;
}
function invalidatePhoto(){
  photoEpoch++;photoScan=null;$('photo-field').replaceChildren();$('photo-confirm').checked=false;$('photo-origin').textContent='';updatePhoto();
}
function clearImage(){preparedBlob=null;invalidatePhoto();$('photo-status').textContent='';imageVersion++;imageAbort?.abort();imageAbort=null;if(outputURL)URL.revokeObjectURL(outputURL);outputURL=null;$('preview').hidden=true;$('preview').removeAttribute('src');$('download').hidden=true;$('download').removeAttribute('href');}
function updateApply(){ $('apply').disabled=busy||!scan||!$('confirm').checked||![...$('fields').querySelectorAll('.field')].some(row=> row.querySelector('input[type=checkbox]').checked && row.querySelector('.value').value.trim()); }
function invalidate(){invalidatePhoto();epoch++;scan=null;$('fields').replaceChildren();$('confirm').checked=false;$('origin').textContent='';updateApply();}
function render(fields){
  $('fields').replaceChildren();
  const profile=parseProfile($('profile').value);
  for(const field of fields){
    const row=document.createElement('div');row.className='field';row.dataset.fieldId=field.id;
    const choice=document.createElement('label');choice.className='choice';
    const checkbox=document.createElement('input');checkbox.type='checkbox';choice.append(checkbox,safeText('span',field.label+(field.required?' *':'')));
    let value;
    if(field.type==='select-one'){
      value=document.createElement('select');
      const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent=tr('Choose manually','खुद चुनें');value.append(placeholder);
      for(const option of field.options){const opt=document.createElement('option');opt.value=option.value;opt.textContent=option.label;value.append(opt);}
    }else{
      value=document.createElement('input');value.type=field.type==='textarea'?'text':field.type;value.maxLength=field.maxLength;
    }
    value.className='value';value.setAttribute('aria-label',tr('Value for ','वैल्यू: ')+field.label);
    const suggestion=propose(field,profile);
    if(suggestion)value.value=suggestion.value;
    const note=safeText('small',suggestion?tr('Suggested from ','सुझाव स्रोत: ')+suggestion.source+tr(' • line ',' • पंक्ति ')+suggestion.line+tr(' — verify before selecting',' — चुनने से पहले जाँचें'):tr('No unambiguous match. Enter manually.','स्पष्ट मिलान नहीं मिला। खुद भरें।'));
    checkbox.addEventListener('change',()=>{$('confirm').checked=false;updateApply()});
    value.addEventListener('input',()=>{$('confirm').checked=false;note.textContent=tr('Manually edited; review before filling.','खुद संपादित किया; भरने से पहले जाँचें।');updateApply()});
    row.append(choice,value,note);$('fields').append(row);
  }
  $('confirm').checked=false;updateApply();
}
async function activeTab(){
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
  if(!Number.isInteger(tab?.id))throw new Error('Open an HTTPS form and click the extension icon.');
  const url=new URL(tab.url??'');
  if(url.protocol!=='https:'&&!(url.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(url.hostname)))throw new Error('Open an HTTPS form (HTTP is limited to local test pages).');
  return tab;
}
async function scanForm(){
  invalidate();const op=epoch;busy=true;$('scan').disabled=true;updateApply();
  try{
    const tab=await activeTab(),token=crypto.randomUUID();
    const [result]=await chrome.scripting.executeScript({target:{tabId:tab.id,frameIds:[0]},func:pageTask,args:['scan',{token}]});
    if(op!==epoch)return;
    if(!result?.result?.ok)throw new Error('The page cannot be scanned.');
    const verification=await activeTab();
    if(op!==epoch||verification.id!==tab.id||verification.url!==tab.url)throw new Error('stale tab');
    scan={tabId:tab.id,url:tab.url,windowId:tab.windowId,token,fields:result.result.fields,documentId:result.documentId};
    $('origin').textContent=tr('Reviewing: ','समीक्षा: ')+result.result.url;
    render(scan.fields);
    status(scan.fields.length?tr(scan.fields.length+' empty supported fields. Nothing selected by default.',scan.fields.length+' समर्थित खाली फ़ील्ड। कोई फ़ील्ड पहले से चयनित नहीं।'):tr('No safe empty fields found. Private, hidden, unsupported and nonempty fields are skipped.','कोई सुरक्षित खाली फ़ील्ड नहीं मिला। निजी, छिपे, असमर्थित और भरे फ़ील्ड छोड़े गए हैं।'));
  }catch{if(op===epoch){invalidate();status(tr('Cannot scan this tab. Open a supported form, then click the extension toolbar icon.','टैब स्कैन नहीं हो सका। समर्थित फ़ॉर्म खोलकर एक्सटेंशन आइकन दबाएँ।'));}}
  finally{busy=false;$('scan').disabled=false;updateApply()}
}
async function apply(){
  if(!scan||busy||!$('confirm').checked)return;
  const currentScan=scan, op=epoch;
  const changes=[...$('fields').querySelectorAll('.field')].filter(row=>row.querySelector('input[type=checkbox]').checked).map(row=>({id:row.dataset.fieldId,value:row.querySelector('.value').value}));
  if(!changes.length || changes.some(change=>!change.value.trim())){status(tr('Select fields with nonempty reviewed values.','समीक्षित वैल्यू वाले फ़ील्ड चुनें।'));return;}
  busy=true;$('scan').disabled=true;updateApply();
  try{
    const tab=await activeTab();
    if(op!==epoch||tab.id!==currentScan.tabId||tab.url!==currentScan.url||tab.windowId!==currentScan.windowId)throw new Error('stale');
    const recheck=await activeTab();
    if(op!==epoch||recheck.id!==tab.id||recheck.url!==tab.url||recheck.windowId!==tab.windowId)throw new Error('stale tab');
    const target=currentScan.documentId?{tabId:tab.id,documentIds:[currentScan.documentId]}:{tabId:tab.id,frameIds:[0]};
    const [execution]=await chrome.scripting.executeScript({target,func:pageTask,args:['apply',{token:currentScan.token,changes}]});
    if(op!==epoch)return;
    if(!execution?.result?.ok)throw new Error('stale');
    const results=execution.result.results, filled=results.filter(x=>x.status==='filled').length;
    invalidate();status(tr(filled+' of '+changes.length+' fields filled. Check the form, then submit manually if correct.',changes.length+' में से '+filled+' फ़ील्ड भरे गए। फ़ॉर्म जाँचकर खुद सबमिट करें।'));
  }catch{if(op===epoch){invalidate();status(tr('No further filling permitted. Form changed, access expired, or a value failed validation. Review page and scan again.','आगे भरना रोक दिया गया। फ़ॉर्म बदल गया, अनुमति समाप्त हुई या वैल्यू गलत है। पेज जाँचें और दोबारा स्कैन करें।'));}}
  finally{busy=false;$('scan').disabled=false;updateApply()}
}
$('scan').addEventListener('click',scanForm);$('apply').addEventListener('click',apply);$('confirm').addEventListener('change',updateApply);
$('profile').addEventListener('input',()=>{if(scan){invalidate();status(tr('Details changed. Scan again to review fresh suggestions.','विवरण बदला। नए सुझावों के लिए दोबारा स्कैन करें।'))}});
chrome.tabs.onActivated.addListener(()=>{invalidate();status(tr('Active tab changed. Scan again.','सक्रिय टैब बदल गया। फिर स्कैन करें।'))});
chrome.windows?.onFocusChanged?.addListener(()=>{invalidate();status(tr('Window focus changed. Scan again.','विंडो बदल गई। फिर स्कैन करें।'))});
chrome.tabs.onUpdated.addListener((tabId,change)=>{if((scan?.tabId===tabId||photoScan?.tabId===tabId) && (change.url||change.status==='loading')){invalidate();status(tr('Page changed. Scan again.','पेज बदला। फिर स्कैन करें।'))}});
$('language').addEventListener('click',()=>{
  hindi=!hindi;document.documentElement.lang=hindi?'hi':'en';$('language').textContent=hindi?'English':'हिंदी';
  document.querySelectorAll('[data-en][data-hi]').forEach(node=>{node.textContent=node.dataset[hindi?'hi':'en']});
  invalidate();status(tr('Language changed. Scan again.','भाषा बदली। फिर स्कैन करें।'));updateOcrNote();
});
for(const id of ['image','width','height','kb','format','fit','crop-x','crop-y','crop-width','crop-height','image-confirm'])$(id).addEventListener('input',()=>{clearImage();imageStatus('')});
$('prepare').addEventListener('click',async()=>{
  clearImage();const version=imageVersion;const file=$('image').files[0];
  if(!file||!$('image-confirm').checked){imageStatus(tr('Choose a non-sensitive image and confirm.','गैर-संवेदनशील इमेज चुनें व पुष्टि करें।'));return;}
  $('prepare').disabled=true;imageAbort=new AbortController();
  const numeric=id=>$(id).value===''?undefined:Number($(id).value);
  try{
    const cropValues=['crop-x','crop-y','crop-width','crop-height'].map(numeric);
    const crop=cropValues.every(x=>x===undefined)?undefined:{x:cropValues[0],y:cropValues[1],width:cropValues[2],height:cropValues[3]};
    const kb=numeric('kb'), result=await prepareImage(file,{width:numeric('width'),height:numeric('height'),format:$('format').value,fit:$('fit').value,crop,maxBytes:kb===undefined?undefined:Math.floor(kb*1000),signal:imageAbort.signal});
    if(imageVersion!==version)return;
    preparedBlob=result.blob;updatePhoto();
    outputURL=URL.createObjectURL(result.blob);$('preview').src=outputURL;$('preview').hidden=false;
    $('download').href=outputURL;$('download').download='toolvines-photo.'+(result.format==='jpeg'?'jpg':result.format);$('download').hidden=false;
    imageStatus(result.width+' × '+result.height+' px • '+result.bytes+' bytes');
  }catch{if(imageVersion===version)imageStatus(tr('Image could not be prepared to these limits. Check dimensions, format and maximum size.','इन सीमाओं में इमेज तैयार नहीं हुई। आयाम, फ़ॉर्मेट और अधिकतम साइज़ जाँचें।'))}
  finally{$('prepare').disabled=false}
});
$('photo-field').addEventListener('change',()=>{$('photo-confirm').checked=false;updatePhoto()});
$('photo-confirm').addEventListener('change',updatePhoto);
function photoStatus(text){$('photo-status').textContent=text}
$('scan-photo').addEventListener('click',async()=>{
  if(!preparedBlob||preparedBlob.size>2*1024*1024||photoBusy)return;
  invalidatePhoto();const op=photoEpoch,blob=preparedBlob;photoBusy=true;updatePhoto();
  try{
    const tab=await activeTab(),token=crypto.randomUUID();
    const [result]=await chrome.scripting.executeScript({target:{tabId:tab.id,frameIds:[0]},func:pageTask,args:['scan-photo',{token,mime:blob.type}]});
    const verify=await activeTab();
    if(op!==photoEpoch||preparedBlob!==blob||tab.id!==verify.id||tab.url!==verify.url||tab.windowId!==verify.windowId||!result?.documentId||!result?.result?.ok)throw new Error('stale');
    photoScan={tabId:tab.id,url:tab.url,windowId:tab.windowId,documentId:result.documentId,token,mime:blob.type};
    $('photo-origin').textContent=tr('Target website: ','लक्ष्य वेबसाइट: ')+result.result.url;
    const blank=document.createElement('option');blank.value='';blank.textContent=tr('Choose one explicitly','एक फ़ील्ड खुद चुनें');$('photo-field').append(blank);
    for(const field of result.result.fields){const option=document.createElement('option');option.value=field.id;option.textContent=field.label;$('photo-field').append(option);}
    if(!result.result.fields.length){invalidatePhoto();photoStatus(tr('No supported empty photo field. Use manual download.','समर्थित खाली फोटो फ़ील्ड नहीं मिला। डाउनलोड करें।'));}
    else photoStatus(tr('Review the image preview and choose the intended field.','फोटो प्रीव्यू देखकर सही फ़ील्ड चुनें।'));
  }catch{if(op===photoEpoch){invalidatePhoto();photoStatus(tr('Unable to inspect photo fields. Use manual download.','फोटो फ़ील्ड नहीं देख सके। डाउनलोड विकल्प इस्तेमाल करें।'));}}
  finally{photoBusy=false;updatePhoto()}
});
$('attach-photo').addEventListener('click',async()=>{
  if(!photoScan||!preparedBlob||preparedBlob.size>2*1024*1024||photoBusy||!$('photo-confirm').checked||!$('photo-field').value)return;
  const snapshot=photoScan,op=photoEpoch,blob=preparedBlob,id=$('photo-field').value;
  photoBusy=true;updatePhoto();
  try{
    const bytes=new Uint8Array(await blob.arrayBuffer());
    let binary='';for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384));
    const tab=await activeTab();
    if(op!==photoEpoch||preparedBlob!==blob||tab.id!==snapshot.tabId||tab.url!==snapshot.url||tab.windowId!==snapshot.windowId)throw new Error('stale');
    const [result]=await chrome.scripting.executeScript({target:{tabId:tab.id,documentIds:[snapshot.documentId]},func:pageTask,args:['attach-photo',{token:snapshot.token,id,mime:blob.type,size:bytes.length,base64:btoa(binary)}]});
    if(op!==photoEpoch)return;
    invalidatePhoto();
    photoStatus(result?.result?.status==='attached'?tr('Photo is attached to the field. Upload/submission is not verified; review the website.','फोटो फ़ील्ड में जुड़ी है। अपलोड/सबमिशन सत्यापित नहीं है; वेबसाइट जाँचें।'):tr('Attachment not confirmed. Check the website before using manual download.','फोटो जुड़ने की पुष्टि नहीं हुई। डाउनलोड विकल्प से पहले वेबसाइट जाँचें।'));
  }catch{if(op===photoEpoch){invalidatePhoto();photoStatus(tr('Attachment not confirmed. Check the page; use manual download if needed.','फोटो जुड़ने की पुष्टि नहीं। वेबसाइट जाँचें; ज़रूरत हो तो डाउनलोड करें।'));}}
  finally{photoBusy=false;updatePhoto();}
});
let ocrAvailable=false,ocrEpoch=0;
function updateOcrNote(){ $('ocr').disabled=!ocrAvailable; $('ocr-note').textContent=ocrAvailable?tr('OCR is local. Review recognized text; clear labels can be matched automatically.','OCR स्थानीय है। पहचाने गए टेक्स्ट की जाँच करें; स्पष्ट लेबल अपने-आप मिल सकते हैं।'):tr('OCR model assets are not bundled in this build. Paste or type text instead.','इस बिल्ड में OCR मॉडल नहीं हैं। टेक्स्ट लिखें या पेस्ट करें।'); }
fetch(chrome.runtime.getURL('ocr/available.json')).then(r=>{if(r.ok)ocrAvailable=true;updateOcrNote()}).catch(updateOcrNote);
for(const id of ['ocr-file','ocr-lang'])$(id).addEventListener('input',()=>{ocrEpoch++; void ocrWorker?.terminate().catch(()=>{});ocrWorker=null;updateOcrNote()});
$('ocr').addEventListener('click',async()=>{
  const file=$('ocr-file').files[0];
  if(!file||file.size>10_000_000||!['image/jpeg','image/png','image/webp'].includes(file.type)){ $('ocr-note').textContent=tr('Choose a JPG, PNG or WebP under 10 MB.','10 MB से कम JPG, PNG या WebP चुनें।');return;}
  const token=++ocrEpoch, originalProfile=$('profile').value;$('ocr').disabled=true;
  let worker;
  try {
    await inspectImage(file);
    if(token!==ocrEpoch)return;
    const {createWorker}=await import('tesseract.js');
    const base=chrome.runtime.getURL('ocr/');
    worker=await createWorker($('ocr-lang').value,1,{workerPath:base+'worker.min.js',corePath:base,langPath:base,workerBlobURL:false,cacheMethod:'none',logger:m=>{if(token===ocrEpoch)$('ocr-note').textContent=tr('Reading locally… ','स्थानीय रूप से पढ़ रहे हैं… ')+Math.round((m.progress??0)*100)+'%'}});
    if(token!==ocrEpoch)return;
    ocrWorker=worker;
    const {data}=await worker.recognize(file);
    if(token!==ocrEpoch)return;
    if($('profile').value!==originalProfile){$('ocr-note').textContent=tr('Details changed during OCR. Result discarded to preserve your edits.','OCR चलने के दौरान विवरण बदला। आपके संपादन सुरक्षित रखने के लिए परिणाम छोड़ा।');return;}
    $('profile').value=data.text.slice(0,30_000);
    invalidate();$('ocr-note').textContent=tr('OCR text ready. Review the text and scan; label: value format improves matching.','OCR टेक्स्ट तैयार। जाँच कर स्कैन करें; लेबल: वैल्यू से मिलान बेहतर होगा।');
  } catch {if(token===ocrEpoch)$('ocr-note').textContent=tr('OCR could not read this image. Type or paste the values instead.','OCR इमेज नहीं पढ़ सका। वैल्यू लिखें या पेस्ट करें।')}
  finally{await worker?.terminate().catch(()=>{});if(ocrWorker===worker)ocrWorker=null;if(token===ocrEpoch)$('ocr').disabled=!ocrAvailable;}
});
$('clear').addEventListener('click',()=>{
  invalidate();ocrEpoch++;void ocrWorker?.terminate().catch(()=>{});ocrWorker=null;$('profile').value='';$('ocr-file').value='';$('image').value='';$('image-confirm').checked=false;for(const id of ['width','height','kb','crop-x','crop-y','crop-width','crop-height'])$(id).value='';$('format').value='jpeg';$('fit').value='contain';clearImage();imageStatus('');updateOcrNote();status(tr('Session cleared. Values already filled on the website remain there.','सेशन मिटा दिया। वेबसाइट में पहले भरी वैल्यू वहीं हैं।'));
});
window.addEventListener('pagehide',()=>{clearImage();void ocrWorker?.terminate().catch(()=>{});});
updateOcrNote();
