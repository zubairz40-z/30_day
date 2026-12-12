import sharp from 'sharp';
import { readFileSync } from 'node:fs';

const svg = readFileSync('public/icon.svg');
// Maskable: full-bleed background, artwork inside the safe zone.
const maskable = Buffer.from(
  svg.toString().replace('rx="112"', 'rx="0"').replace('<circle', '<g transform="translate(51.2 51.2) scale(0.8)"><circle').replace('</svg>', '</g></svg>'),
);
await sharp(svg).resize(180, 180).flatten({ background: '#FAF8F4' }).png().toFile('public/apple-touch-icon.png');
await sharp(svg).resize(192, 192).png().toFile('public/pwa-192.png');
await sharp(svg).resize(512, 512).png().toFile('public/pwa-512.png');
await sharp(maskable).resize(512, 512).png().toFile('public/pwa-512-maskable.png');
await sharp(svg).resize(48, 48).png().toFile('public/favicon.png');
console.log('icons written');
