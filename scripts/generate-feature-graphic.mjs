/**
 * Generate feature graphic (1024x500) for Google Play Store
 * Mascot + logo text + triangle decorations on cream background
 */
import sharp from 'sharp';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const assetsDir = path.join(__dirname, '..', 'assets');
const storeDir = path.join(__dirname, '..', 'store');

const W = 1024;
const H = 500;
const BG = '#FFF8F0';

function createOverlaySvg() {
  // Triangle decorations
  const triangles = [
    { points: '40,60 60,20 80,60', fill: '#FFB7C5' },
    { points: '120,40 135,10 150,40', fill: '#87CEEB' },
    { points: '50,440 70,400 90,440', fill: '#98FB98' },
    { points: '950,50 970,15 990,50', fill: '#FFD700' },
    { points: '900,430 920,395 940,430', fill: '#DDA0DD' },
    { points: '960,250 980,220 1000,250', fill: '#87CEEB' },
    { points: '30,250 50,220 70,250', fill: '#FFA07A' },
    { points: '880,80 895,50 910,80', fill: '#98FB98' },
    { points: '140,460 155,435 170,460', fill: '#FFD700' },
  ];

  const polys = triangles
    .map(t => `<polygon points="${t.points}" fill="${t.fill}" opacity="0.7"/>`)
    .join('\n');

  // "snappoly" text styled similar to logo
  const text = `
    <text x="620" y="220" font-family="Arial Rounded MT Bold, Arial, sans-serif" font-size="96" font-weight="bold" text-anchor="middle">
      <tspan fill="#F59E0B">s</tspan><tspan fill="#FB923C">n</tspan><tspan fill="#A78BFA">a</tspan><tspan fill="#F9A8D4">p</tspan><tspan fill="#86EFAC">p</tspan><tspan fill="#FDE047">o</tspan><tspan fill="#93C5FD">l</tspan><tspan fill="#FCA5A5">y</tspan>
    </text>
    <text x="620" y="300" font-family="Arial, sans-serif" font-size="32" fill="#9CA3AF" text-anchor="middle">
      しゃしんをカクカクアートにしよう！
    </text>
  `;

  return `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    ${polys}
    ${text}
  </svg>`;
}

async function generate() {
  const mascot = await sharp(path.join(assetsDir, 'mascot.png'))
    .resize(360, 360, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .toBuffer();

  const overlaySvg = Buffer.from(createOverlaySvg());

  await sharp({
    create: { width: W, height: H, channels: 4, background: BG }
  })
    .composite([
      { input: overlaySvg, top: 0, left: 0 },
      { input: mascot, top: 80, left: 60 },
    ])
    .png()
    .toFile(path.join(storeDir, 'feature-graphic.png'));

  console.log('feature-graphic.png generated');
}

await generate();
