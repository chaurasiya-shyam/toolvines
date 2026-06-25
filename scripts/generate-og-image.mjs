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
    <!-- Premium dark gradient background matching developer tool aesthetics -->
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#090D16" />
      <stop offset="50%" stop-color="#0E1726" />
      <stop offset="100%" stop-color="#05080E" />
    </linearGradient>

    <!-- Indigo glow in top left -->
    <radialGradient id="indigoGlow" cx="20%" cy="20%" r="60%">
      <stop offset="0%" stop-color="#4F46E5" stop-opacity="0.35" />
      <stop offset="100%" stop-color="#4F46E5" stop-opacity="0" />
    </radialGradient>

    <!-- Cyan glow in bottom right -->
    <radialGradient id="cyanGlow" cx="80%" cy="80%" r="60%">
      <stop offset="0%" stop-color="#06B6D4" stop-opacity="0.28" />
      <stop offset="100%" stop-color="#06B6D4" stop-opacity="0" />
    </radialGradient>
    
    <!-- Premium Accent line gradient at the top -->
    <linearGradient id="accentLine" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#6366F1" />
      <stop offset="50%" stop-color="#06B6D4" />
      <stop offset="100%" stop-color="#10B981" />
    </linearGradient>
  </defs>

  <!-- Base background -->
  <rect width="${width}" height="${height}" fill="url(#bg)"/>
  
  <!-- Glow overlays -->
  <rect width="${width}" height="${height}" fill="url(#indigoGlow)"/>
  <rect width="${width}" height="${height}" fill="url(#cyanGlow)"/>

  <!-- Technical grid pattern overlay -->
  <path d="M 0,90 L 1200,90 M 0,180 L 1200,180 M 0,270 L 1200,270 M 0,360 L 1200,360 M 0,450 L 1200,450 M 0,540 L 1200,540" stroke="#FFFFFF" stroke-opacity="0.012" stroke-width="1" />
  <path d="M 150,0 L 150,630 M 300,0 L 300,630 M 450,0 L 450,630 M 600,0 L 600,630 M 750,0 L 750,630 M 900,0 L 900,630 M 1050,0 L 1050,630" stroke="#FFFFFF" stroke-opacity="0.012" stroke-width="1" />

  <!-- Accent line at the top -->
  <rect x="0" y="0" width="${width}" height="8" fill="url(#accentLine)"/>
</svg>
`;

async function main() {
  const logoBuffer = await readFile(path.join(publicDir, 'logo.png'));

  // Premium Logo resized to 170px
  const logo = await sharp(logoBuffer)
    .resize(170, 170)
    .png()
    .toBuffer();

  // Load tools list to count and round to multiple of 25
  let toolCount = 330; // fallback default
  try {
    const allToolsContent = await readFile(path.join(publicDir, 'all-tools.json'), 'utf8');
    const tools = JSON.parse(allToolsContent);
    toolCount = tools.length;
  } catch (err) {
    console.warn('Could not read all-tools.json, using fallback count 330.', err);
  }

  const roundedCount = Math.floor(toolCount / 10) * 10;

  const textSvg = `
<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="instaGrad" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#FCE100"/>
      <stop offset="40%" stop-color="#E1306C"/>
      <stop offset="100%" stop-color="#4F5BD5"/>
    </linearGradient>
  </defs>
  <style>
    .title { font-family: 'Space Grotesk', 'Segoe UI', Inter, Arial, sans-serif; font-weight: 800; font-size: 80px; fill: #FFFFFF; letter-spacing: -0.02em; }
    .badge { font-family: 'Segoe UI', Inter, Arial, sans-serif; font-weight: 700; font-size: 13px; fill: #38BDF8; letter-spacing: 0.15em; }
    .subtitle { font-family: 'Segoe UI', Inter, Arial, sans-serif; font-weight: 700; font-size: 40px; fill: #F8FAFC; letter-spacing: -0.01em; }
    
    .meta-title { font-family: 'Segoe UI', Inter, Arial, sans-serif; font-weight: 700; font-size: 20px; fill: #818CF8; letter-spacing: 0.08em; text-transform: uppercase; }
    .meta-value { font-family: 'Segoe UI', Inter, Arial, sans-serif; font-weight: 500; font-size: 22px; fill: #E2E8F0; }
    .meta-check { font-family: 'Segoe UI', Inter, Arial, sans-serif; font-weight: 700; font-size: 22px; fill: #34D399; }

    .badge-bg { fill: #1E293B; stroke: #334155; stroke-width: 1.5; rx: 6px; }

    .footer-domain { font-family: 'Space Grotesk', 'Segoe UI', Inter, Arial, sans-serif; font-weight: 700; font-size: 16px; fill: #38BDF8; letter-spacing: -0.01em; }
    .footer-label { font-family: 'Segoe UI', Inter, Arial, sans-serif; font-weight: 700; font-size: 13px; fill: #475569; letter-spacing: 0.05em; text-transform: uppercase; }
    .footer-value { font-family: 'Segoe UI', Inter, Arial, sans-serif; font-weight: 600; font-size: 13px; fill: #94A3B8; }
  </style>
  
  <!-- Category Badge at top -->
  <rect x="285" y="85" width="134" height="32" class="badge-bg" />
  <text x="301" y="106" class="badge">PLATFORM</text>
  
  <!-- Main Title & Subtitle -->
  <text x="285" y="180" class="title">ToolVines</text>
  <text x="285" y="245" class="subtitle">${roundedCount}+ Free Browser-Based Tools</text>
  
  <!-- Content Divider line -->
  <line x1="80" y1="320" x2="1120" y2="320" stroke="#1E293B" stroke-width="1.5" stroke-dasharray="6 6" />
  
  <!-- Core Categories (Left Column) -->
  <text x="80" y="365" class="meta-title">Core Categories</text>
  <text x="80" y="415" class="meta-value">Images • PDFs • Documents • AI Tools</text>
  <text x="80" y="455" class="meta-value">Calculators • Developer Tools • Utilities</text>
  
  <!-- Privacy &amp; Security (Right Column) -->
  <text x="680" y="365" class="meta-title">Privacy First</text>
  
  <!-- Bullet 1 -->
  <text x="680" y="415" class="meta-check">✓</text>
  <text x="710" y="415" class="meta-value">100% Client-Side Processing</text>
  
  <!-- Bullet 2 -->
  <text x="680" y="455" class="meta-check">✓</text>
  <text x="710" y="455" class="meta-value">Zero File Uploads</text>
 
  <!-- Bullet 3 -->
  <text x="680" y="495" class="meta-check">✓</text>
  <text x="710" y="495" class="meta-value">Fast &amp; Secure</text>
 
  <!-- Footer Divider line -->
  <line x1="80" y1="535" x2="1120" y2="535" stroke="#1E293B" stroke-width="1" />
 
  <!-- Footer Content -->
  <!-- Left Side: Domain -->
  <g transform="translate(80, 563)">
    <circle cx="8" cy="8" r="7" fill="none" stroke="#38BDF8" stroke-width="1.5"/>
    <ellipse cx="8" cy="8" rx="2.5" ry="7" fill="none" stroke="#38BDF8" stroke-width="1"/>
    <line x1="1" y1="8" x2="15" y2="8" stroke="#38BDF8" stroke-width="1"/>
  </g>
  <text x="102" y="576" class="footer-domain">toolvines.com</text>
 
  <!-- Column 2: Instagram -->
  <g transform="translate(300, 563)">
    <rect x="1" y="1" width="14" height="14" rx="4.5" fill="none" stroke="url(#instaGrad)" stroke-width="1.8"/>
    <circle cx="8" cy="8" r="3" fill="none" stroke="url(#instaGrad)" stroke-width="1.8"/>
    <circle cx="11.5" cy="4.5" r="0.8" fill="url(#instaGrad)"/>
  </g>
  <text x="322" y="576">
    <tspan class="footer-label">Instagram </tspan>
    <tspan class="footer-value">@toolvines</tspan>
  </text>
 
  <!-- Column 3: LinkedIn -->
  <g transform="translate(530, 563)">
    <rect x="1" y="1" width="14" height="14" rx="2.5" fill="#0A66C2"/>
    <text x="3" y="11" font-family="'Segoe UI', Arial, sans-serif" font-weight="900" font-size="9" fill="#FFFFFF">in</text>
  </g>
  <text x="552" y="576">
    <tspan class="footer-label">LinkedIn </tspan>
    <tspan class="footer-value">ToolVines</tspan>
  </text>
 
  <!-- Column 4: Facebook -->
  <g transform="translate(750, 563)">
    <rect x="1" y="1" width="14" height="14" rx="2.5" fill="#1877F2"/>
    <text x="5" y="12" font-family="'Segoe UI', Arial, sans-serif" font-weight="900" font-size="11" fill="#FFFFFF">f</text>
  </g>
  <text x="772" y="576">
    <tspan class="footer-label">Facebook </tspan>
    <tspan class="footer-value">ToolVines</tspan>
  </text>
 
  <!-- Column 5: YouTube -->
  <g transform="translate(960, 564)">
    <rect x="1" y="1" width="16" height="12" rx="3.5" fill="#FF0000"/>
    <polygon points="7,4 7,10 11.5,7" fill="#FFFFFF"/>
  </g>
  <text x="984" y="576">
    <tspan class="footer-label">YouTube </tspan>
    <tspan class="footer-value">ToolVinesOfficial</tspan>
  </text>
</svg>
`;

  await sharp(Buffer.from(backgroundSvg))
    .composite([
      { input: logo, left: 80, top: 85 },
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
