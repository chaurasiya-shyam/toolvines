import {build} from 'esbuild';
import {mkdir,cp,rm,readdir,stat,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {readFile} from 'node:fs/promises';
const here=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const repo=path.resolve(here,'../..');
const output=path.join(here,'dist');
const require=createRequire(path.join(repo,'package.json'));
await rm(output,{recursive:true,force:true});
await mkdir(output,{recursive:true});
await Promise.all(['manifest.json','panel.html','panel.css','background.js'].map(f=>cp(path.join(here,f),path.join(output,f))));
await cp(path.join(here,'icons'),path.join(output,'icons'),{recursive:true});
await build({entryPoints:[path.join(here,'panel-ui.js')],outfile:path.join(output,'panel.js'),bundle:true,platform:'browser',format:'esm',target:'chrome116',minify:true,legalComments:'linked'});
// Optional local model bundle. Never download models automatically at runtime.
if(process.env.TOOLVINES_OCR_LANG_DIR){
  const langDir=path.resolve(process.env.TOOLVINES_OCR_LANG_DIR), target=path.join(output,'ocr');
  const names=['eng.traineddata.gz','hin.traineddata.gz'];
  const hashes={'eng.traineddata.gz':'7d4322bd2a7749724879683fc3912cb542f19906c83bcc1a52132556427170b2','hin.traineddata.gz':'4c73ffc59d497c186b19d1e90f5d721d678ea6b2e277b719bee4e2af12271825'};
  for(const name of names){const info=await stat(path.join(langDir,name));if(!info.isFile()||info.size<100_000||info.size>10_000_000)throw new Error('Missing/invalid local traineddata: '+name);const raw=gunzipSync(await readFile(path.join(langDir,name)),{maxOutputLength:10_000_000});if(createHash('sha256').update(raw).digest('hex')!==hashes[name])throw new Error('Unverified traineddata: '+name)}
  if(createHash('sha256').update(await readFile(path.join(langDir,'LICENSE'))).digest('hex')!=='cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30')throw new Error('Unverified traineddata license');
  const tessPackage=path.dirname(require.resolve('tesseract.js/package.json'));
  const tessRequire=createRequire(path.join(tessPackage,'package.json'));
  const core=path.dirname(tessRequire.resolve('tesseract.js-core/package.json'));
  await mkdir(target,{recursive:true});
  await cp(path.join(tessPackage,'dist','worker.min.js'),path.join(target,'worker.min.js'));
  await cp(path.join(tessPackage,'dist','worker.min.js.LICENSE.txt'),path.join(target,'worker.min.js.LICENSE.txt'));
  for(const file of await readdir(core)){if(/-lstm\.wasm(?:\.js)?$/.test(file))await cp(path.join(core,file),path.join(target,file));}
  for(const name of names)await cp(path.join(langDir,name),path.join(target,name));
  for(const [directory,label] of [[tessPackage,'tesseract-js'],[core,'tesseract-core'],[langDir,'traineddata']]){
    for(const name of await readdir(directory)){if(/^licen[cs]e(?:\.|$)/i.test(name))await cp(path.join(directory,name),path.join(target,label+'-'+name));}
  }
  await writeFile(path.join(target,'available.json'),'{"languages":["eng","hin"]}\n');
  console.log('Local English/Hindi OCR bundled. Verify asset provenance and licenses before distribution.');
}else console.warn('OCR disabled: supply local eng.traineddata.gz and hin.traineddata.gz in TOOLVINES_OCR_LANG_DIR to bundle it.');
console.log('Built '+output);
