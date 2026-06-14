import { readFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const publicDir = path.join(root, 'public');

const width = 1200;
const height = 630;

const backgroundSvg = `
<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1200" y2="630" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#0F2D80"/>
      <stop offset="1" stop-color="#1F6FD3"/>
    </linearGradient>
    <linearGradient id="orb" x1="820" y1="430" x2="1180" y2="690" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#22C55E" stop-opacity="0.34"/>
      <stop offset="1" stop-color="#4ADE80" stop-opacity="0.1"/>
    </linearGradient>
  </defs>

  <rect width="1200" height="630" fill="url(#bg)"/>
  <circle cx="100" cy="80" r="190" fill="#FFFFFF" fill-opacity="0.12"/>
  <circle cx="1120" cy="510" r="230" fill="url(#orb)"/>
</svg>
`;

const textSvg = `
<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
  <style>
    .title { font: 800 84px 'Segoe UI', Inter, Arial, sans-serif; fill: #FFFFFF; }
    .subtitle { font: 700 54px 'Segoe UI', Inter, Arial, sans-serif; fill: #E2E8F0; }
    .meta { font: 500 42px 'Segoe UI', Inter, Arial, sans-serif; fill: #DDE7FB; }
  </style>
  <text x="260" y="190" class="title">ToolVines</text>
  <text x="260" y="280" class="subtitle">Free Browser-Based Tools</text>
  <text x="260" y="370" class="meta">Images • PDFs • Documents • Productivity</text>
  <text x="260" y="440" class="meta">Fast • Secure • Privacy-Friendly</text>
</svg>
`;

async function main() {
  const logoBuffer = await readFile(path.join(publicDir, 'logo.png'));

  const logo = await sharp(logoBuffer)
    .resize(132, 132)
    .png()
    .toBuffer();

  await sharp(Buffer.from(backgroundSvg))
    .composite([
      { input: logo, left: 92, top: 78 },
      { input: Buffer.from(textSvg), left: 0, top: 0 },
    ])
    .png({ compressionLevel: 9, quality: 100 })
    .toFile(path.join(publicDir, 'og-image.png'));

  console.log('og-image.png updated.');
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
