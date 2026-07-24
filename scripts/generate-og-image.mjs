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
    <!-- Dark Space Canvas Gradient -->
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#070A12" />
      <stop offset="50%" stop-color="#0B1120" />
      <stop offset="100%" stop-color="#030509" />
    </linearGradient>

    <!-- Blue/Cyan Radial Glow (Left) -->
    <radialGradient id="blueGlow" cx="20%" cy="30%" r="60%">
      <stop offset="0%" stop-color="#3B82F6" stop-opacity="0.30" />
      <stop offset="100%" stop-color="#06B6D4" stop-opacity="0" />
    </radialGradient>

    <!-- Indigo/Violet Radial Glow (Right) -->
    <radialGradient id="violetGlow" cx="80%" cy="70%" r="60%">
      <stop offset="0%" stop-color="#8B5CF6" stop-opacity="0.25" />
      <stop offset="100%" stop-color="#6366F1" stop-opacity="0" />
    </radialGradient>
    
    <!-- Multi-stop Top Accent Line Gradient -->
    <linearGradient id="accentLine" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#3B82F6" />
      <stop offset="33%" stop-color="#06B6D4" />
      <stop offset="66%" stop-color="#6366F1" />
      <stop offset="100%" stop-color="#8B5CF6" />
    </linearGradient>

    <!-- Glassmorphic Card Border Gradient -->
    <linearGradient id="glassBorder" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.25" />
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.05" />
    </linearGradient>
  </defs>

  <!-- Base background -->
  <rect width="${width}" height="${height}" fill="url(#bg)"/>
  
  <!-- Radial Glow Overlays -->
  <rect width="${width}" height="${height}" fill="url(#blueGlow)"/>
  <rect width="${width}" height="${height}" fill="url(#violetGlow)"/>

  <!-- Technical Grid Pattern Overlay -->
  <path d="M 0,90 L 1200,90 M 0,180 L 1200,180 M 0,270 L 1200,270 M 0,360 L 1200,360 M 0,450 L 1200,450 M 0,540 L 1200,540" stroke="#FFFFFF" stroke-opacity="0.015" stroke-width="1" />
  <path d="M 150,0 L 150,630 M 300,0 L 300,630 M 450,0 L 450,630 M 600,0 L 600,630 M 750,0 L 750,630 M 900,0 L 900,630 M 1050,0 L 1050,630" stroke="#FFFFFF" stroke-opacity="0.015" stroke-width="1" />

  <!-- Top Accent Bar -->
  <rect x="0" y="0" width="${width}" height="6" fill="url(#accentLine)"/>

  <!-- Glassmorphic Card Frame behind Logo -->
  <rect x="70" y="70" width="170" height="170" rx="36" fill="#0F172A" fill-opacity="0.7" stroke="url(#glassBorder)" stroke-width="1.5" />
</svg>
`;

async function main() {
  const logoBuffer = await readFile(path.join(publicDir, 'logo.png'));

  // Resize logo for placement inside the glassmorphic frame
  const logo = await sharp(logoBuffer)
    .resize(138, 138)
    .png()
    .toBuffer();

  // Load tools list to count and round
  let toolCount = 330;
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
    <!-- Synced Gradients -->
    <linearGradient id="toolGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#60A5FA" />
      <stop offset="100%" stop-color="#22D3EE" />
    </linearGradient>
    <linearGradient id="vinesGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#818CF8" />
      <stop offset="100%" stop-color="#A78BFA" />
    </linearGradient>

    <!-- Social Gradients -->
    <linearGradient id="instaGrad" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#FCE100"/>
      <stop offset="40%" stop-color="#E1306C"/>
      <stop offset="100%" stop-color="#4F5BD5"/>
    </linearGradient>
  </defs>
  <style>
    .title { font-family: 'Space Grotesk', 'Segoe UI', Inter, sans-serif; font-weight: 800; font-size: 76px; letter-spacing: -0.02em; }
    .badge { font-family: 'Segoe UI', Inter, sans-serif; font-weight: 700; font-size: 12px; fill: #38BDF8; letter-spacing: 0.18em; }
    .subtitle { font-family: 'Segoe UI', Inter, sans-serif; font-weight: 700; font-size: 34px; fill: #F8FAFC; letter-spacing: -0.01em; }
    
    .meta-title { font-family: 'Segoe UI', Inter, sans-serif; font-weight: 700; font-size: 18px; fill: #94A3B8; letter-spacing: 0.1em; text-transform: uppercase; }
    .meta-value { font-family: 'Segoe UI', Inter, sans-serif; font-weight: 500; font-size: 20px; fill: #E2E8F0; }

    .badge-bg { fill: #1E293B; stroke: #334155; stroke-width: 1.5; rx: 6px; }

    .cat-pill { font-family: 'Segoe UI', Inter, sans-serif; font-weight: 700; font-size: 13px; }

    .footer-domain { font-family: 'Space Grotesk', 'Segoe UI', Inter, sans-serif; font-weight: 700; font-size: 16px; fill: #38BDF8; letter-spacing: -0.01em; }
    .footer-label { font-family: 'Segoe UI', Inter, sans-serif; font-weight: 700; font-size: 13px; fill: #475569; letter-spacing: 0.05em; text-transform: uppercase; }
    .footer-value { font-family: 'Segoe UI', Inter, sans-serif; font-weight: 600; font-size: 13px; fill: #94A3B8; }
  </style>
  
  <!-- Platform Category Badge at top -->
  <rect x="270" y="86" width="134" height="30" class="badge-bg" />
  <text x="286" y="106" class="badge">PLATFORM</text>
  
  <!-- Synced Main Title & Subtitle -->
  <text x="270" y="175" class="title">
    <tspan fill="url(#toolGrad)">Tool</tspan><tspan fill="url(#vinesGrad)">Vines</tspan>
  </text>
  <text x="270" y="232" class="subtitle">${roundedCount}+ Free Browser-Based Tools</text>
  
  <!-- Divider Line -->
  <line x1="70" y1="300" x2="1130" y2="300" stroke="#1E293B" stroke-width="1.5" stroke-dasharray="6 6" />
  
  <!-- Core Categories Matrix (Left Column) -->
  <text x="70" y="345" class="meta-title">Core Categories</text>
  
  <!-- Category Badges Pill Matrix -->
  <g transform="translate(70, 370)">
    <!-- PDF Tools Pill -->
    <rect x="0" y="0" width="110" height="34" rx="10" fill="#F43F5E" fill-opacity="0.15" stroke="#F43F5E" stroke-opacity="0.4" stroke-width="1" />
    <text x="14" y="22" class="cat-pill" fill="#FB7185">PDF Tools</text>

    <!-- Image Tools Pill -->
    <rect x="122" y="0" width="124" height="34" rx="10" fill="#0EA5E9" fill-opacity="0.15" stroke="#0EA5E9" stroke-opacity="0.4" stroke-width="1" />
    <text x="136" y="22" class="cat-pill" fill="#38BDF8">Image Tools</text>

    <!-- AI Tools Pill -->
    <rect x="258" y="0" width="96" height="34" rx="10" fill="#D946EF" fill-opacity="0.15" stroke="#D946EF" stroke-opacity="0.4" stroke-width="1" />
    <text x="272" y="22" class="cat-pill" fill="#E879F9">AI Tools</text>

    <!-- Calculators Pill -->
    <rect x="0" y="46" width="118" height="34" rx="10" fill="#10B981" fill-opacity="0.15" stroke="#10B981" stroke-opacity="0.4" stroke-width="1" />
    <text x="14" y="68" class="cat-pill" fill="#34D399">Calculators</text>

    <!-- Dev Tools Pill -->
    <rect x="130" y="46" width="144" height="34" rx="10" fill="#6366F1" fill-opacity="0.15" stroke="#6366F1" stroke-opacity="0.4" stroke-width="1" />
    <text x="144" y="68" class="cat-pill" fill="#818CF8">Developer Tools</text>
  </g>
  
  <!-- Privacy First Column (Right Column) -->
  <text x="680" y="345" class="meta-title">Privacy First</text>
  
  <!-- Bullet 1 -->
  <g transform="translate(680, 375)">
    <circle cx="10" cy="10" r="10" fill="#06B6D4" fill-opacity="0.15" stroke="#06B6D4" stroke-width="1.5" />
    <path d="M6 10 L9 13 L14 7" stroke="#34D399" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none" />
  </g>
  <text x="712" y="392" class="meta-value">100% Client-Side Processing</text>
  
  <!-- Bullet 2 -->
  <g transform="translate(680, 420)">
    <circle cx="10" cy="10" r="10" fill="#06B6D4" fill-opacity="0.15" stroke="#06B6D4" stroke-width="1.5" />
    <path d="M6 10 L9 13 L14 7" stroke="#34D399" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none" />
  </g>
  <text x="712" y="437" class="meta-value">Zero File Uploads Required</text>
 
  <!-- Bullet 3 -->
  <g transform="translate(680, 465)">
    <circle cx="10" cy="10" r="10" fill="#06B6D4" fill-opacity="0.15" stroke="#06B6D4" stroke-width="1.5" />
    <path d="M6 10 L9 13 L14 7" stroke="#34D399" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none" />
  </g>
  <text x="712" y="482" class="meta-value">Fast, Secure &amp; Open Source</text>
 
  <!-- Footer Divider Line -->
  <line x1="70" y1="535" x2="1130" y2="535" stroke="#1E293B" stroke-width="1" />
 
  <!-- Footer Content -->
  <!-- Left Side: Domain -->
  <g transform="translate(70, 563)">
    <circle cx="8" cy="8" r="7" fill="none" stroke="#38BDF8" stroke-width="1.5"/>
    <ellipse cx="8" cy="8" rx="2.5" ry="7" fill="none" stroke="#38BDF8" stroke-width="1"/>
    <line x1="1" y1="8" x2="15" y2="8" stroke="#38BDF8" stroke-width="1"/>
  </g>
  <text x="92" y="576" class="footer-domain">toolvines.com</text>
 
  <!-- Instagram -->
  <g transform="translate(300, 563)">
    <rect x="1" y="1" width="14" height="14" rx="4.5" fill="none" stroke="url(#instaGrad)" stroke-width="1.8"/>
    <circle cx="8" cy="8" r="3" fill="none" stroke="url(#instaGrad)" stroke-width="1.8"/>
    <circle cx="11.5" cy="4.5" r="0.8" fill="url(#instaGrad)"/>
  </g>
  <text x="322" y="576">
    <tspan class="footer-label">Instagram </tspan>
    <tspan class="footer-value">@_neelstack</tspan>
  </text>
 
  <!-- LinkedIn -->
  <g transform="translate(530, 563)">
    <rect x="1" y="1" width="14" height="14" rx="2.5" fill="#0A66C2"/>
    <text x="3" y="11" font-family="'Segoe UI', Arial, sans-serif" font-weight="900" font-size="9" fill="#FFFFFF">in</text>
  </g>
  <text x="552" y="576">
    <tspan class="footer-label">LinkedIn </tspan>
    <tspan class="footer-value">neelstack</tspan>
  </text>
 
  <!-- Facebook -->
  <g transform="translate(750, 563)">
    <rect x="1" y="1" width="14" height="14" rx="2.5" fill="#1877F2"/>
    <text x="5" y="12" font-family="'Segoe UI', Arial, sans-serif" font-weight="900" font-size="11" fill="#FFFFFF">f</text>
  </g>
  <text x="772" y="576">
    <tspan class="footer-label">Facebook </tspan>
    <tspan class="footer-value">ToolVines</tspan>
  </text>
 
  <!-- YouTube -->
  <g transform="translate(960, 564)">
    <rect x="1" y="1" width="16" height="12" rx="3.5" fill="#FF0000"/>
    <polygon points="7,4 7,10 11.5,7" fill="#FFFFFF"/>
  </g>
  <text x="984" y="576">
    <tspan class="footer-label">YouTube </tspan>
    <tspan class="footer-value">@neelstack</tspan>
  </text>
</svg>
`;

  await sharp(Buffer.from(backgroundSvg))
    .composite([
      { input: logo, left: 86, top: 86 },
      { input: Buffer.from(textSvg), left: 0, top: 0 },
    ])
    .png({ compressionLevel: 9, quality: 100 })
    .toFile(path.join(publicDir, 'og-image.png'));

  console.log('og-image.png updated with redesigned layout.');
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
