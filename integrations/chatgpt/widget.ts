import { inspectImage, prepareImage } from '../../lib/image-processing/browser';
import { recipeSchema } from './recipes.mjs';

const byId = <T extends HTMLElement>(id:string) => document.getElementById(id) as T;
const inp = (id:string) => byId<HTMLInputElement>(id);
const sel = (id:string) => byId<HTMLSelectElement>(id);
const consent = inp('consent'), fileInput = inp('file'), settings=byId<HTMLFieldSetElement>('settings');
const process = byId<HTMLButtonElement>('process');
const status = byId('status');
let source: File | undefined, sourceUrl: string|undefined, resultUrl: string|undefined;
let result: Blob | undefined, resultFormat='jpeg', revision=0, busy=false;
let controller: AbortController|undefined;
function message(text:string,error=false){status.textContent=text;status.classList.toggle('error',error);}
function setBusy(value:boolean){busy=value;settings.disabled=!source || busy;process.disabled=!source || busy;fileInput.disabled=!consent.checked || busy;}
function revoke(url:string|undefined){if(url) URL.revokeObjectURL(url);}
function clearOutput(){revoke(resultUrl);resultUrl=undefined;result=undefined;byId<HTMLImageElement>('after').removeAttribute('src');byId('afterPanel').hidden=true;byId('result').hidden=true;}
function invalidate(){revision++;controller?.abort();clearOutput();}
function clearImage(){invalidate();source=undefined;revoke(sourceUrl);sourceUrl=undefined;fileInput.value='';byId<HTMLImageElement>('before').removeAttribute('src');byId('previews').hidden=true;setBusy(false);message('');}
function num(id:string):number|undefined{const value=inp(id).value;return value===''?undefined:Number(value);}
function required(id:string){const n=num(id);if(n===undefined||!Number.isInteger(n))throw new Error('Enter all crop coordinates and dimensions.');return n;}
function applyRecipe(raw:unknown){
  const parsed=recipeSchema.safeParse(raw);if(!parsed.success)return;
  const r=parsed.data;invalidate();setBusy(false);
  sel('format').value=r.format;inp('quality').value=String(Math.round(r.quality*100));inp('width').value=r.width===undefined?'':String(r.width);inp('height').value=r.height===undefined?'':String(r.height);sel('fit').value=r.fit??'contain';inp('bytes').value=r.maxBytes===undefined?'':String(r.maxBytes);
  inp('enableCrop').checked=Boolean(r.crop)||r.operation==='crop_image';byId('cropFields').hidden=!inp('enableCrop').checked;
  if(r.crop){inp('x').value=String(r.crop.x);inp('y').value=String(r.crop.y);inp('cw').value=String(r.crop.width);inp('ch').value=String(r.crop.height);}
  message('Review the requested settings, then select an image and process.');
}
consent.addEventListener('change',()=>{if(!consent.checked)clearImage();fileInput.disabled=!consent.checked || busy;});
fileInput.addEventListener('change',async()=>{
  const selected=fileInput.files?.[0];clearImage();if(!selected||!consent.checked)return;
  const run=++revision;setBusy(true);
  try{
    const info=await inspectImage(selected);if(run!==revision)return;
    source=selected;sourceUrl=URL.createObjectURL(selected);byId<HTMLImageElement>('before').src=sourceUrl;byId('beforeInfo').textContent=`${info.width} × ${info.height} px · ${selected.size.toLocaleString()} bytes · ${info.format.toUpperCase()}`;byId('previews').hidden=false;
    if(!inp('cw').value)inp('cw').value=String(info.width);if(!inp('ch').value)inp('ch').value=String(info.height);
    message('Image ready. Verify output settings before processing.');
  }catch(e){if(run===revision)message(e instanceof Error?e.message:'Could not read this image.',true);}
  finally{if(run===revision)setBusy(false);}
});
settings.addEventListener('input',()=>{invalidate();byId('cropFields').hidden=!inp('enableCrop').checked;});
byId('reset').addEventListener('click',clearImage);
process.addEventListener('click',async()=>{
  if(!source||busy||!consent.checked)return;
  invalidate();const run=revision;controller=new AbortController();setBusy(true);message('Processing locally…');
  try{
    const options={format:sel('format').value as 'jpeg'|'png'|'webp',width:num('width'),height:num('height'),fit:sel('fit').value as 'contain'|'cover'|'stretch',maxBytes:num('bytes'),quality:(num('quality')??92)/100,signal:controller.signal,...(inp('enableCrop').checked?{crop:{x:required('x'),y:required('y'),width:required('cw'),height:required('ch')}}:{})};
    const output=await prepareImage(source,options);if(run!==revision)return;
    result=output.blob;resultFormat=output.format;resultUrl=URL.createObjectURL(result);byId<HTMLImageElement>('after').src=resultUrl;byId('afterInfo').textContent=`${output.width} × ${output.height} px · ${output.bytes.toLocaleString()} bytes · ${output.format.toUpperCase()}`;byId('afterPanel').hidden=false;
    byId('resultInfo').textContent=options.maxBytes===undefined?'Ready to download':`Verified: ${output.bytes.toLocaleString()} ≤ ${options.maxBytes.toLocaleString()} bytes`;byId('result').hidden=false;message('Processing complete.');
  }catch(e){if(run===revision)message(e instanceof Error?e.message:'Processing failed.',true);}
  finally{if(run===revision)setBusy(false);}
});
byId('download').addEventListener('click',()=>{if(!resultUrl||!result)return;const a=document.createElement('a');a.href=resultUrl;a.download='toolvines-image.'+(resultFormat==='jpeg'?'jpg':resultFormat);a.click();});
window.addEventListener('pagehide',clearImage);

// MCP Apps host bridge. No file, filename, extracted content, or output bytes ever sent to the host.
const accept=(data:unknown)=>{if(typeof data==='object'&&data!==null&&'recipe' in data){applyRecipe(data.recipe);}};
window.addEventListener('message',event=>{
  if(event.source!==window.parent)return;
  const msg=event.data;
  if(msg?.jsonrpc==='2.0' && msg?.id===1 && msg.result){window.parent.postMessage({jsonrpc:'2.0',method:'ui/notifications/initialized'},'*');}
  if(msg?.jsonrpc==='2.0' && msg?.method==='ui/notifications/tool-result')accept(msg.params?.structuredContent);
});
if(window.parent!==window)window.parent.postMessage({jsonrpc:'2.0',id:1,method:'ui/initialize',params:{protocolVersion:'2026-01-26',appInfo:{name:'ToolVines Image Studio',version:'0.1.0'},appCapabilities:{}}},'*');
type Legacy = Window & {openai?:{toolOutput?:unknown}};
accept((window as Legacy).openai?.toolOutput);
window.addEventListener('openai:set_globals',()=>accept((window as Legacy).openai?.toolOutput));
