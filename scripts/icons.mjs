// Makes all icon files from one drawing: node scripts/icons.mjs
// src/app/logo.tsx has the same two shapes in the colors of the theme.
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const left =
  "M256 104V352L230 408C225 419 218 424 206 424H152C132 424 122 410 130 392C142 368 164 340 172 308C114 308 88 300 88 276C88 240 146 212 195 199C191 190 188 180 188 168C188 132 216 104 256 104Z";
const right =
  "M256 104V352L282 408C287 419 294 424 306 424H360C380 424 390 410 382 392C370 368 348 340 340 308C398 308 424 300 424 276C424 240 366 212 317 199C321 190 324 180 324 168C324 132 296 104 256 104Z";

const light = (id, x, y, r, color, power) =>
  `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${x}" cy="${y}" r="${r}"><stop stop-color="${color}" stop-opacity="${power}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;
const fade = (id, x2, from, to) =>
  `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="256" y1="104" x2="${x2}" y2="424"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`;

// radius: the corners of the tile. scale: the size of the meeple.
function icon({ radius, scale }) {
  const tile = (fill) =>
    `<rect width="512" height="512" rx="${radius}" fill="${fill}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="night" x2="0" y2="1"><stop stop-color="#2a2466"/><stop offset="1" stop-color="#12122e"/></linearGradient>
    ${light("violet", 120, 60, 360, "#6f55f0", 0.8)}
    ${light("blue", 480, 250, 300, "#1f7fc4", 0.35)}
    ${light("pink", 150, 520, 300, "#b2449c", 0.4)}
    ${fade("left", 136, "#ffffff", "#b9adff")}
    ${fade("right", 376, "#a899ff", "#7a60f0")}
  </defs>
  ${["night", "violet", "blue", "pink"].map((id) => tile(`url(#${id})`)).join("\n  ")}
  <g transform="translate(256 256) scale(${scale}) translate(-256 -264)">
    <path d="${right}" fill="url(#right)"/>
    <path d="${left}" fill="url(#left)"/>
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
// A browser tab is small, so the meeple is larger there.
const tab = icon({ radius: 112, scale: 1.28 });
const app = icon({ radius: 112, scale: 1.1 });
// The phone cuts the corners of these two.
const apple = icon({ radius: 0, scale: 1.1 });
const maskable = icon({ radius: 0, scale: 0.96 });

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
