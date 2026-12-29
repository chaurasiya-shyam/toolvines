// Release-time only. Pinned public Apache-2.0 Tesseract language assets.
import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import path from 'node:path';
const revision='87416418657359cb625c412a48b6e1d6d41c29bd';
const hashes={
  'eng.traineddata':'7d4322bd2a7749724879683fc3912cb542f19906c83bcc1a52132556427170b2',
  'hin.traineddata':'4c73ffc59d497c186b19d1e90f5d721d678ea6b2e277b719bee4e2af12271825',
  LICENSE:'cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30'
};
const output=process.argv[2];
if(!output)throw new Error('Usage: node fetch-models.mjs <local destination directory>');
await mkdir(output,{recursive:true});
for(const [file,expected] of Object.entries(hashes)){
  const response=await fetch('https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/'+revision+'/'+file,{redirect:'error',signal:AbortSignal.timeout(60_000)});
  if(!response.ok)throw new Error('Download failed: '+file);
  const bytes=Buffer.from(await response.arrayBuffer());
  if(createHash('sha256').update(bytes).digest('hex')!==expected)throw new Error('Hash mismatch: '+file);
  await writeFile(path.join(output,file.endsWith('.traineddata')?file+'.gz':file),file.endsWith('.traineddata')?gzipSync(bytes):bytes);
}
console.log('Verified and saved '+revision+' language data to '+output);
