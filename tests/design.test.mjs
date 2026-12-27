import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../src/", import.meta.url);
const files = (await readdir(root, { recursive: true })).filter((f) =>
  f.endsWith(".css"),
);
const sheets = await Promise.all(
  files.map(async (name) => ({
    name,
    css: (await readFile(new URL(name, root), "utf8")).replace(
      /\/\*[\s\S]*?\*\//g,
      "",
    ),
  })),
);
/** Each "property: value" of all the stylesheets. */
const declarations = sheets.flatMap(({ name, css }) =>
  [...css.matchAll(/(?<=[{;]\s*)([a-z-]+):\s*([^;{}]+);/g)].map(
    ([, property, value]) => ({
      name,
      property,
      value: value.replace(/\s+/g, " "),
    }),
  ),
);
const wrong = (rows) => rows.map((d) => `${d.name}: ${d.property}: ${d.value}`);

test("each font size and radius comes from the scales", () => {
  assert.ok(declarations.length > 1000);
  assert.deepEqual(
    wrong(
      declarations.filter(
        ({ property, value }) =>
          property === "font-size" &&
          !/^var\(--text-(xs|sm|md|lg|xl|2xl|3xl|4xl)\)$/.test(value) &&
          // iOS zooms in on a field with smaller text.
          !["inherit", "16px !important"].includes(value),
      ),
    ),
    [],
  );
  assert.deepEqual(
    wrong(
      declarations.filter(
        ({ property, value }) =>
          property === "border-radius" && /\d(px|rem)/.test(value),
      ),
    ),
    [],
  );
});

test("each space is on the 8-point grid, or the half step of 4", () => {
  const spaces = declarations.filter(({ property }) =>
    /^(padding|margin|gap|row-gap|column-gap|scroll-padding)/.test(property),
  );
  assert.ok(spaces.length > 300);
  assert.deepEqual(
    wrong(
      spaces.filter(({ value }) =>
        [...value.matchAll(/([\d.]+)px/g)].some(
          ([, n]) => Number(n) % 8 && Number(n) !== 4,
        ),
      ),
    ),
    [],
  );
});

test("a color is a token, not a fixed value in a component", () => {
  assert.deepEqual(
    wrong(
      declarations.filter(
        ({ name, value }) =>
          /#[0-9a-f]{3,8}\b/i.test(value) &&
          // The page color behind the shell and the swatches of the theme menu.
          !["app/styles/tokens.css", "app/globals.css"].includes(name),
      ),
    ),
    [],
  );
});

test("only the bars and the overlays have a backdrop filter", () => {
  const found = sheets.flatMap(({ css }) =>
    [...css.matchAll(/([^{};]+)\{[^{}]*backdrop-filter: blur/g)].map(([, s]) =>
      s.trim(),
    ),
  );
  assert.deepEqual(found.sort(), [
    ".mobile-bar",
    ".play-tile-date,\n.play-badge",
    ".tab-bar",
    ".topline",
    "aside",
    "dialog",
    "dialog::backdrop",
  ]);
});

// The colors of each theme, with the values of the themes that it extends.
const tokens = sheets.find((s) => s.name.endsWith("tokens.css")).css;
const block = (selector) =>
  Object.fromEntries(
    [
      ...tokens
        .split(selector + " {")[1]
        .split("}")[0]
        .matchAll(/(--[\w-]+):\s*([^;]+);/g),
    ].map(([, k, v]) => [k, v]),
  );
const dark = block("\n.shell"),
  light = { ...dark, ...block("\n.shell.light") };
const themes = {
  dark,
  light,
  ember: { ...dark, ...block("\n.shell.ember") },
  lagoon: { ...dark, ...block("\n.shell.lagoon") },
  sand: { ...light, ...block("\n.shell.sand") },
};
function color(text) {
  const hex = /^#([0-9a-f]{6})$/i.exec(text);
  if (hex)
    return {
      rgb: [0, 2, 4].map((i) => parseInt(hex[1].slice(i, i + 2), 16)),
      a: 1,
    };
  const [r, g, b, a = 1] = /^rgb\(([^)]+)\)$/
    .exec(text)[1]
    .split(/[\s/]+/)
    .map(Number);
  return { rgb: [r, g, b], a };
}
const over = (back, { rgb, a }) => back.map((c, i) => c + (rgb[i] - c) * a);
const luminance = (rgb) =>
  rgb
    .map((c) => c / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
function contrast(a, b) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

for (const [name, theme] of Object.entries(themes))
  test(`the text of ${name} is readable on each layer of glass`, () => {
    const get = (key) => color(theme[key]);
    const page = get("--bg").rgb;
    const lights = [1, 2, 3].map((n) =>
      over(page, { ...get("--light-" + n), a: Number(theme["--light-power"]) }),
    );
    const ambient = [page, ...lights];
    // The brightest and the darkest cover, on each ambient color.
    const dim = Number(theme["--stage-dim"]) * 255;
    const stage = ambient.flatMap((back) =>
      [dim, 0].map((v) =>
        over(back, { rgb: [v, v, v], a: Number(theme["--stage-power"]) }),
      ),
    );
    const failures = [];
    const check = (text, layer, backs) => {
      for (const back of backs) {
        const value = contrast(get(text).rgb, back);
        if (value < 4.5)
          failures.push(`${text} on ${layer}: ${value.toFixed(2)}`);
      }
    };
    check("--muted", "the page", ambient);
    check("--accent", "the page", ambient);
    check("--text", "the light of a cover", stage);
    check("--stage-muted", "the light of a cover", stage);
    for (const glass of ["--glass-card", "--glass-float", "--glass-overlay"]) {
      const backs = [...ambient, ...stage].map((b) => over(b, get(glass)));
      const inner = backs.flatMap((b) => [
        b,
        over(b, get("--glass-control")),
        over(b, get("--well")),
      ]);
      for (const text of ["--text", "--muted", "--accent"])
        check(text, glass, inner);
      for (const text of [
        "--gold-text",
        "--gain",
        "--decline",
        "--period-then",
      ])
        check(text, glass, backs);
    }
    check("--brand-ink", "--brand", [get("--brand").rgb]);
    check("--brand-ink", "--brand-strong", [get("--brand-strong").rgb]);
    for (const text of ["--text", "--accent"])
      check(text, "--active", [get("--active").rgb]);
    for (const text of ["--text", "--muted"])
      check(text, "--hover", [get("--hover").rgb]);
    assert.deepEqual([...new Set(failures)], []);
  });

test("the URL of each app icon has the hash of its image", async () => {
  const folder = new URL("../public/", import.meta.url);
  const { icons } = JSON.parse(
    await readFile(new URL("manifest.webmanifest", folder), "utf8"),
  );
  for (const { src } of icons) {
    const [path, version] = src.split("?v=");
    const data = await readFile(new URL("." + path, folder));
    const hash = createHash("sha256").update(data).digest("hex").slice(0, 8);
    assert.equal(version, hash, path + ": run node scripts/icons.mjs");
  }
});
