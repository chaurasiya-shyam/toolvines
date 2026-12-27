import { build } from 'esbuild';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
const result = await build({ entryPoints:['widget.ts'], bundle:true, write:false, minify:true, platform:'browser', format:'iife', target:['es2022'], legalComments:'inline' });
const html = await readFile('widget.html','utf8');
const js = result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
await mkdir('dist',{recursive:true});
await writeFile('dist/widget.html',html.replace('<!-- WIDGET_SCRIPT -->',()=>'<script>'+js+'</script>'));
