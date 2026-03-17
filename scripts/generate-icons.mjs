/**
 * Generate app icons from mascot.png
 * - icon.png (1024x1024): mascot + triangle decorations + cream bg
 * - adaptive-icon.png (1024x1024): mascot centered in safe zone (682px)
 * - splash-icon.png (288x288): mascot only
 */
import sharp from 'sharp';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const assetsDir = path.join(__dirname, '..', 'assets');

const BG_COLOR = '#FFF8F0';
const SIZE = 1024;
const SAFE_ZONE = 682; // 2/3 of 1024

// Triangle decorations as SVG overlay
function createTrianglesSvg(w, h) {
  const triangles = [
    // top-left area
    { points: '80,120 110,70 140,120', fill: '#FFB7C5' },   // pink
    { points: '160,60 180,20 200,60', fill: '#87CEEB' },     // blue
    { points: '50,220 70,180 90,220', fill: '#98FB98' },     // green
    // top-right area
    { points: '860,100 890,50 920,100', fill: '#FFD700' },   // gold
    { points: '780,60 800,20 820,60', fill: '#DDA0DD' },     // plum
    { points: '920,200 940,160 960,200', fill: '#87CEEB' },  // blue
    // bottom-left area
    { points: '100,820 130,770 160,820', fill: '#FFD700' },  // gold
    { points: '60,900 80,860 100,900', fill: '#DDA0DD' },    // plum
    // bottom-right area
    { points: '880,850 910,800 940,850', fill: '#98FB98' },  // green
    { points: '820,920 840,880 860,920', fill: '#FFB7C5' },  // pink
    // small accent triangles
    { points: '250,40 262,15 274,40', fill: '#FFA07A' },     // salmon
    { points: '740,940 752,915 764,940', fill: '#FFA07A' },  // salmon
    { points: '940,500 960,470 980,500', fill: '#98FB98' },  // green
    { points: '40,500 60,470 80,500', fill: '#FFB7C5' },     // pink
  ];

  const polys = triangles
    .map(t => `<polygon points="${t.points}" fill="${t.fill}" opacity="0.7"/>`)
    .join('\n    ');

  return `<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">
    ${polys}
  </svg>`;
}

async function generateIcon() {
  // Fill most of the icon — mascot needs to be big for phone home screens
  const mascot = await sharp(path.join(assetsDir, 'mascot.png'))
    .resize(900, 900, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .toBuffer();

  const trianglesSvg = Buffer.from(createTrianglesSvg(SIZE, SIZE));

  await sharp({
    create: { width: SIZE, height: SIZE, channels: 4, background: BG_COLOR }
  })
    .composite([
      { input: trianglesSvg, top: 0, left: 0 },
      { input: mascot, top: 80, left: 62 },
    ])
    .png()
    .toFile(path.join(assetsDir, 'icon.png'));

  console.log('icon.png generated');
}

async function generateAdaptiveIcon() {
  // Mascot must fit within central 682px safe zone
  const mascotSize = Math.round(SAFE_ZONE * 0.95); // ~648px — fill safe zone
  const mascot = await sharp(path.join(assetsDir, 'mascot.png'))
    .resize(mascotSize, mascotSize, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .toBuffer();

  const offset = Math.round((SIZE - mascotSize) / 2);

  await sharp({
    create: { width: SIZE, height: SIZE, channels: 4, background: BG_COLOR }
  })
    .composite([
      { input: mascot, top: offset, left: offset },
    ])
    .png()
    .toFile(path.join(assetsDir, 'adaptive-icon.png'));

  console.log('adaptive-icon.png generated');
}

async function generateSplashIcon() {
  const mascot = await sharp(path.join(assetsDir, 'mascot.png'))
    .resize(288, 288, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .toBuffer();

  await sharp({
    create: { width: 288, height: 288, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } }
  })
    .composite([{ input: mascot, top: 0, left: 0 }])
    .png()
    .toFile(path.join(assetsDir, 'splash-icon.png'));

  console.log('splash-icon.png generated');
}

await generateIcon();
await generateAdaptiveIcon();
await generateSplashIcon();
console.log('All icons generated!');
