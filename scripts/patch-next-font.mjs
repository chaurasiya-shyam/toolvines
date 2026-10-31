import fs from 'node:fs';
import path from 'node:path';

const targetFile = path.join(process.cwd(), 'node_modules', 'next', 'dist', 'compiled', '@next', 'font', 'dist', 'google', 'loader.js');

if (fs.existsSync(targetFile)) {
  const content = fs.readFileSync(targetFile, 'utf8');
  const target = 'const ext = /\\.(woff|woff2|eot|ttf|otf)$/.exec(googleFontFileUrl)[1];';
  const replacement = `const cleanUrl = googleFontFileUrl.replace(/['"]/g, '').split('?')[0].trim();
  const extMatch = /\\.(woff|woff2|eot|ttf|otf)$/i.exec(cleanUrl) || /\\.(woff|woff2|eot|ttf|otf)/i.exec(googleFontFileUrl);
  if (!extMatch) console.error('[next/font/google debug] Unexpected googleFontFileUrl:', JSON.stringify(googleFontFileUrl));
  const ext = extMatch ? extMatch[1] : 'woff2';`;

  if (content.includes(target)) {
    fs.writeFileSync(targetFile, content.replace(target, replacement));
    console.log('Successfully patched loader.js');
  } else {
    console.log('Target not found or already patched');
  }
}

