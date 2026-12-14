import assert from "node:assert";
import fs from "node:fs";
import * as sass from "sass";
import path from "node:path";

const source = fs.readFileSync(new URL("../src/styles/foundations/tokens.css", import.meta.url), "utf8");
const manifest = JSON.parse(fs.readFileSync(new URL("../dist/design-tokens.json", import.meta.url), "utf8"));
const declarations = source.split("\n").map(line => line.trim()).filter(line => line.startsWith("--dfe-"));
const expected = Object.fromEntries(declarations.map(line => {
  const colon = line.indexOf(":");
  return [line.slice(0, colon), line.slice(colon + 1, line.lastIndexOf(";")).trim()];
}));

const values = Object.fromEntries(manifest.map(token => [token.name, token.value]));
for (const [name, value] of Object.entries(expected)) {
  assert.strictEqual(values[name], value);
}

const standard = ["primary", "tint-25", "tint-50", "tint-80", "tint-95", "shade-25", "shade-50"];
const families = {
  blue: [...standard, "shade-10"],
  green: standard,
  teal: [...standard, "accent"],
  purple: standard,
  magenta: standard,
  red: standard,
  orange: standard,
  yellow: standard,
  brown: ["primary", "tint-25", "tint-50", "tint-95"],
  black: ["primary", "tint-25", "tint-50", "tint-80", "tint-95"],
  white: ["primary"]
};
const paletteDeclarations = Object.entries(families).flatMap(([family, variants]) =>
  variants.map(variant => {
    const name = `--dfe-color-${family}${variant === "primary" ? "" : `-${variant}`}`;
    return `${name}: #{colour.govuk-colour("${family}", $variant: "${variant}")};`;
  })
);
const upstream = sass.compileString(
  '@use "govuk/helpers/colour"; :root {' + paletteDeclarations.join("\n") + "}",
  { loadPaths: [path.resolve("node_modules/govuk-frontend/dist")] }
).css;
const upstreamTokens = Array.from(upstream.matchAll(/(--dfe-[a-z0-9-]+):\s*([^;]+);/g));
assert.strictEqual(manifest.length, declarations.length + upstreamTokens.length);
assert.strictEqual(new Set(manifest.map(token => token.name)).size, manifest.length);
for (const [, name, value] of upstreamTokens) {
  assert.strictEqual(values[name], value.trim(), `${name} must match the upstream GOV.UK palette`);
}
assert.strictEqual(values["--dfe-color-brand"], "var(--dfe-color-blue)");
assert.strictEqual(values["--dfe-color-blue"], "#1d70b8");
assert.strictEqual(values["--dfe-color-blue-shade-50"], "#0f385c");
assert.strictEqual(values["--dfe-color-teal-accent"], "#00ffe0");

const css = fs.readFileSync(new URL("../dist/dfe-frontend.css", import.meta.url), "utf8");
for (const token of manifest.filter(token => token.category === "Colours")) {
  assert.ok(css.includes(`.dfe-token-swatch${token.name} { background-color: var(${token.name}); }`));
}
