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
    <!-- Dark slate gradient background matching premium developer tool aesthetics -->
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0B0F19" />
      <stop offset="50%" stop-color="#0E1726" />
      <stop offset="100%" stop-color="#070A10" />
    </linearGradient>

    <!-- Indigo glow in top left -->
    <radialGradient id="indigoGlow" cx="20%" cy="20%" r="55%">
      <stop offset="0%" stop-color="#4F46E5" stop-opacity="0.32" />
      <stop offset="100%" stop-color="#4F46E5" stop-opacity="0" />
    </radialGradient>

    <!-- Cyan/Teal glow in bottom right -->
    <radialGradient id="cyanGlow" cx="80%" cy="80%" r="55%">
      <stop offset="0%" stop-color="#06B6D4" stop-opacity="0.25" />
      <stop offset="100%" stop-color="#06B6D4" stop-opacity="0" />
    </radialGradient>
    
    <!-- Premium Accent line gradient at the top -->
    <linearGradient id="accentLine" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#4F46E5" />
      <stop offset="50%" stop-color="#06B6D4" />
      <stop offset="100%" stop-color="#14B8A6" />
    </linearGradient>
  </defs>

  <!-- Base background -->
  <rect width="${width}" height="${height}" fill="url(#bg)"/>
  
  <!-- Glow overlays -->
  <rect width="${width}" height="${height}" fill="url(#indigoGlow)"/>
  <rect width="${width}" height="${height}" fill="url(#cyanGlow)"/>

  <!-- Subtle grid lines for a technical/developer look -->
  <path d="M 0,100 L 1200,100 M 0,200 L 1200,200 M 0,300 L 1200,300 M 0,400 L 1200,400 M 0,500 L 1200,500" stroke="#FFFFFF" stroke-opacity="0.015" stroke-width="1" />
  <path d="M 200,0 L 200,630 M 400,0 L 400,630 M 600,0 L 600,630 M 800,0 L 800,630 M 1000,0 L 1000,630" stroke="#FFFFFF" stroke-opacity="0.015" stroke-width="1" />

  <!-- Accent line at the top -->
  <rect x="0" y="0" width="${width}" height="8" fill="url(#accentLine)"/>
</svg>
`;

const textSvg = `
<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
  <style>
    .title { font-family: 'Space Grotesk', 'Segoe UI', Inter, Arial, sans-serif; font-weight: 800; font-size: 84px; fill: #FFFFFF; letter-spacing: -0.02em; }
    .badge { font-family: 'Segoe UI', Inter, Arial, sans-serif; font-weight: 700; font-size: 18px; fill: #06B6D4; letter-spacing: 0.15em; }
    .subtitle { font-family: 'Segoe UI', Inter, Arial, sans-serif; font-weight: 700; font-size: 46px; fill: #F1F5F9; letter-spacing: -0.01em; }
    
    .meta-title { font-family: 'Segoe UI', Inter, Arial, sans-serif; font-weight: 700; font-size: 26px; fill: #6366F1; letter-spacing: 0.05em; text-transform: uppercase; }
    .meta-value { font-family: 'Segoe UI', Inter, Arial, sans-serif; font-weight: 500; font-size: 24px; fill: #CBD5E1; }
    .meta-check { font-family: 'Segoe UI', Inter, Arial, sans-serif; font-weight: 700; font-size: 24px; fill: #10B981; }

    .badge-bg { fill: #1E293B; stroke: #334155; stroke-width: 1.5; rx: 6px; }
  </style>
  
  <!-- Category Badge at top -->
  <rect x="270" y="90" width="150" height="34" class="badge-bg" />
  <text x="286" y="113" class="badge">PLATFORM</text>
  
  <!-- Main Title & Subtitle -->
  <text x="270" y="210" class="title">ToolVines</text>
  <text x="270" y="285" class="subtitle">290+ Free Browser-Based Tools</text>
  
  <!-- Divider line -->
  <line x1="270" y1="345" x2="1100" y2="345" stroke="#334155" stroke-width="1.5" stroke-dasharray="6 6" />
  
  <!-- Core Categories (Left Column) -->
  <text x="270" y="405" class="meta-title">Core Categories</text>
  <text x="270" y="455" class="meta-value">Images • PDFs • Documents • AI Tools</text>
  <text x="270" y="495" class="meta-value">Calculators • Developer Tools • Utilities</text>
  
  <!-- Privacy &amp; Security (Right Column) -->
  <text x="760" y="405" class="meta-title">Privacy &amp; Security</text>
  
  <!-- Bullet 1 -->
  <text x="760" y="455" class="meta-check">✓</text>
  <text x="790" y="455" class="meta-value">100% Client-Side Processing</text>
  
  <!-- Bullet 2 -->
  <text x="760" y="495" class="meta-check">✓</text>
  <text x="790" y="495" class="meta-value">Zero File Uploads to Server</text>
</svg>
`;

async function main() {
  const logoBuffer = await readFile(path.join(publicDir, 'logo.png'));

  const logo = await sharp(logoBuffer)
    .resize(150, 150)
    .png()
    .toBuffer();

  await sharp(Buffer.from(backgroundSvg))
    .composite([
      { input: logo, left: 80, top: 110 },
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
