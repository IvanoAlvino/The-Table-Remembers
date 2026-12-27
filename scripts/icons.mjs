// Makes all icon files from one drawing: node scripts/icons.mjs
// src/app/logo.tsx shows icon.svg, so the shapes are only here.
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const hexagon = "256,64 417.1,157 417.1,343 256,436 94.9,343 94.9,157";
// The wide line in the same color makes the corners round.
const slab = (color, y) =>
  `<polygon points="${hexagon}" transform="translate(0 ${y})" fill="${color}" stroke="${color}" stroke-width="24" stroke-linejoin="round"/>`;

// radius: the corners of the background. scale: the size of the island tile.
function icon({ radius, scale }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#ffd08a"/><stop offset="1" stop-color="#ff8f7a"/></linearGradient>
    <clipPath id="tile"><polygon points="${hexagon}"/></clipPath>
  </defs>
  <rect width="512" height="512" rx="${radius}" fill="#0e4b57"/>
  <g transform="translate(256 256) scale(${scale}) translate(-256 -267)">
    ${slab("#072f38", 34)}
    ${slab("#fff3dc", 0)}
    <g clip-path="url(#tile)">
      <rect width="512" height="512" fill="url(#sky)"/>
      <circle cx="312" cy="196" r="52" fill="#fff6d8"/>
      <path d="M60 300L176 160L238 238L290 190L460 330V450H60Z" fill="#c2566b"/>
      <path d="M176 160L206 198L182 214L160 198L140 204Z" fill="#fff3dc"/>
      <path d="M60 312C150 262 240 280 300 312S420 330 470 290V460H60Z" fill="#2f8f72"/>
      <path d="M60 372C150 330 220 350 270 380S400 400 470 350V470H60Z" fill="#1c6a5c"/>
      <path d="M318 318C250 340 352 362 286 392S230 430 226 470H330C330 430 392 410 372 380S300 350 340 318Z" fill="#7fd6d9"/>
    </g>
  </g>
</svg>
`;
}

const png = (svg, size) =>
  sharp(Buffer.from(svg), { density: 288 }).resize(size, size).png().toBuffer();

// An ICO file: a header, one entry of 16 bytes for each image, the images.
function ico(images) {
  const head = Buffer.alloc(6 + 16 * images.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(images.length, 4);
  let offset = head.length;
  images.forEach(({ size, data }, index) => {
    const at = 6 + 16 * index;
    head.writeUInt8(size, at);
    head.writeUInt8(size, at + 1);
    head.writeUInt16LE(1, at + 4);
    head.writeUInt16LE(32, at + 6);
    head.writeUInt32LE(data.length, at + 8);
    head.writeUInt32LE(offset, at + 12);
    offset += data.length;
  });
  return Buffer.concat([head, ...images.map(({ data }) => data)]);
}

const file = (path) => new URL("../" + path, import.meta.url);
// A browser tab is small, so the island tile is larger there.
const tab = icon({ radius: 112, scale: 1.12 });
const app = icon({ radius: 112, scale: 1 });
// The phone cuts the corners of these two.
const apple = icon({ radius: 0, scale: 1 });
const maskable = icon({ radius: 0, scale: 0.9 });

await writeFile(file("src/app/icon.svg"), tab);
await writeFile(
  file("src/app/favicon.ico"),
  ico(
    await Promise.all(
      [16, 32, 48].map(async (size) => ({ size, data: await png(tab, size) })),
    ),
  ),
);
await writeFile(file("src/app/apple-icon.png"), await png(apple, 180));

// An installed app gets a new icon only when the URL of the icon changes, so
// the manifest has a hash of each image. The URL of the manifest must not change.
const manifest = file("public/manifest.webmanifest");
let text = await readFile(manifest, "utf8");
for (const [name, svg, size] of [
  ["192", app, 192],
  ["512", app, 512],
  ["maskable", maskable, 512],
]) {
  const data = await png(svg, size);
  await writeFile(file(`public/icons/${name}.png`), data);
  const hash = createHash("sha256").update(data).digest("hex").slice(0, 8);
  text = text.replace(
    new RegExp(`/icons/${name}\\.png[^"]*`),
    `/icons/${name}.png?v=${hash}`,
  );
}
await writeFile(manifest, text);
