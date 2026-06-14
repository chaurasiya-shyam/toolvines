import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import pngToIco from 'png-to-ico';

const root = process.cwd();
const publicDir = path.join(root, 'public');
const sourceImage = path.join(publicDir, 'logo.png');
const tmpDir = path.join(root, '.tmp-icon-build');

async function renderPng(inputBuffer, size, outputPath) {
  await sharp(inputBuffer)
    .resize(size, size)
    .png({ compressionLevel: 9, quality: 100 })
    .toFile(outputPath);
}

async function main() {
  const source = await readFile(sourceImage);

  await mkdir(tmpDir, { recursive: true });

  const logoPath = path.join(publicDir, 'logo.png');
  const applePath = path.join(publicDir, 'apple-touch-icon.png');
  const icon192Path = path.join(publicDir, 'icon-192.png');
  const icon512Path = path.join(publicDir, 'icon-512.png');

  await renderPng(source, 512, logoPath);
  await renderPng(source, 180, applePath);
  await renderPng(source, 192, icon192Path);
  await renderPng(source, 512, icon512Path);

  const icon16 = path.join(tmpDir, 'favicon-16.png');
  const icon32 = path.join(tmpDir, 'favicon-32.png');
  const icon48 = path.join(tmpDir, 'favicon-48.png');

  await renderPng(source, 16, icon16);
  await renderPng(source, 32, icon32);
  await renderPng(source, 48, icon48);

  const icoBuffer = await pngToIco([icon16, icon32, icon48]);
  await writeFile(path.join(publicDir, 'favicon.ico'), icoBuffer);

  await rm(tmpDir, { recursive: true, force: true });
  console.log('Brand assets generated successfully.');
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
