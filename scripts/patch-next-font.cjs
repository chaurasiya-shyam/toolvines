const fs = require('fs');
const path = 'node_modules/next/dist/compiled/@next/font/dist/google/loader.js';
if (fs.existsSync(path)) {
  let content = fs.readFileSync(path, 'utf8');
  const target = 'const ext = /\\.(woff|woff2|eot|ttf|otf)$/.exec(googleFontFileUrl)[1];';
  const replacement = `const cleanUrl = googleFontFileUrl.replace(/['"]/g, '').split('?')[0].trim();
  const extMatch = /\\.(woff|woff2|eot|ttf|otf)$/i.exec(cleanUrl) || /\\.(woff|woff2|eot|ttf|otf)/i.exec(googleFontFileUrl);
  if (!extMatch) console.error('[next/font/google debug] Unexpected googleFontFileUrl:', JSON.stringify(googleFontFileUrl));
  const ext = extMatch ? extMatch[1] : 'woff2';`;
  if (content.includes(target)) {
    fs.writeFileSync(path, content.replace(target, replacement));
    console.log('Successfully patched loader.js');
  } else {
    console.log('Target not found or already patched');
  }
}

