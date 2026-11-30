#!/usr/bin/env node
/**
 * Generate FORMA app icons from the geometric F mark.
 * Requires: ImageMagick (convert) or sharp (npm i -D sharp)
 *
 * Usage:
 *   node scripts/generate-icons.mjs
 *
 * Outputs:
 *   build/icon.png, build/icon.ico (if ImageMagick)
 *   public/favicon.png, public/icon-256.png
 */
import { existsSync, mkdirSync, writeFileSync } from 'fs';
import { execSync } from 'child_process';

const sizes = [16, 24, 32, 48, 64, 128, 256, 512];
const outDir = 'build';
const publicDir = 'public';

if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });
if (!existsSync(publicDir)) mkdirSync(publicDir, { recursive: true });

const svg = `<?xml version="1.0"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <rect width="128" height="128" rx="24" fill="#0a0a0a"/>
  <rect x="36" y="28" width="64" height="22" rx="4" fill="#f2f2f2"/>
  <rect x="36" y="54" width="22" height="46" rx="4" fill="#f2f2f2"/>
  <rect x="62" y="54" width="38" height="22" rx="4" fill="#9caf88"/>
</svg>`;

console.log('[FORMA] Generating icons...');

try {
  execSync('which convert', { stdio: 'ignore' });
  console.log('Using ImageMagick');
  writeFileSync('/tmp/forma-icon.svg', svg);
  for (const s of sizes) {
    execSync(`convert -background none /tmp/forma-icon.svg -resize ${s}x${s} ${outDir}/icon-${s}.png`);
  }
  execSync(`convert ${outDir}/icon-16.png ${outDir}/icon-32.png ${outDir}/icon-48.png ${outDir}/icon-256.png ${outDir}/icon.ico`);
  execSync(`cp ${outDir}/icon-256.png ${outDir}/icon.png`);
  execSync(`cp ${outDir}/icon-32.png ${publicDir}/favicon.png`);
  execSync(`cp ${outDir}/icon-256.png ${publicDir}/icon-256.png`);
  console.log('Icons generated with ImageMagick');
  process.exit(0);
} catch {
  console.log('ImageMagick not found, trying sharp...');
}

try {
  const sharp = (await import('sharp')).default;
  const buf = Buffer.from(svg);
  for (const s of sizes) {
    await sharp(buf).resize(s, s).png().toFile(`${outDir}/icon-${s}.png`);
  }
  await sharp(buf).resize(256, 256).png().toFile(`${outDir}/icon.png`);
  await sharp(buf).resize(32, 32).png().toFile(`${publicDir}/favicon.png`);
  await sharp(buf).resize(256, 256).png().toFile(`${publicDir}/icon-256.png`);
  console.log('PNG icons generated. For .ico install ImageMagick and re-run.');
} catch (err) {
  console.error('Failed:', err.message);
  console.error('Install ImageMagick or: npm i -D sharp');
  process.exit(1);
}
