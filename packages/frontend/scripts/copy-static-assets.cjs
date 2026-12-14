const fs = require("node:fs");
const path = require("node:path");
const sass = require("sass");

const packageRoot = path.resolve(__dirname, "..");
const sourceAssets = path.join(packageRoot, "src", "assets");
const distributionAssets = path.join(packageRoot, "dist", "assets");
const stylesheets = [
  "foundations/tokens.css",
  "foundations/typography.css",
  "atoms/logo.css",
  "atoms/code.css",
  "atoms/controls.css",
  "molecules/content.css",
  "organisms/header-search.css",
  "organisms/page-header.css",
  "organisms/page-navigation.css",
  "organisms/footer.css",
  "organisms/example.css",
  "organisms/components.css",
  "templates/full-width-layout.css",
  "templates/documentation.css"
];

function copyDirectory(source, destination) {
  fs.mkdirSync(destination, { recursive: true });

  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    const sourcePath = path.join(source, entry.name);
    const destinationPath = path.join(destination, entry.name);

    if (entry.isDirectory()) {
      copyDirectory(sourcePath, destinationPath);
    } else {
      fs.copyFileSync(sourcePath, destinationPath);
    }
  }
}

copyDirectory(sourceAssets, distributionAssets);
const palette = sass.compile(path.join(packageRoot, "src", "styles", "foundations", "palette.scss"), {
  loadPaths: [path.join(packageRoot, "node_modules", "govuk-frontend", "dist")]
}).css;
const tokenSource = fs.readFileSync(path.join(packageRoot, "src", "styles", "foundations", "tokens.css"), "utf8") + "\n" + palette;
const tokens = Array.from(tokenSource.matchAll(/(--dfe-[a-z0-9-]+):\s*([^;]+);/g), ([, name, value]) => ({
  name,
  value: value.trim(),
  category: name.startsWith("--dfe-color-") ? "Colours" : "Layout"
}));
if (tokens.length === 0 || new Set(tokens.map((token) => token.name)).size !== tokens.length) {
  throw new Error("Design token declarations must be non-empty and unique.");
}
fs.writeFileSync(path.join(packageRoot, "dist", "design-tokens.json"), JSON.stringify(tokens, null, 2) + "\n");
fs.writeFileSync(
  path.join(packageRoot, "dist", "dfe-frontend.css"),
  stylesheets
    .map((stylesheet) =>
      stylesheet === "foundations/tokens.css"
        ? tokenSource
        : fs.readFileSync(path.join(packageRoot, "src", "styles", stylesheet), "utf8")
    )
    .join("\n\n") + "\n\n" + tokens
      .filter((token) => token.category === "Colours")
      .map((token) => `.dfe-token-swatch${token.name} { background-color: var(${token.name}); }`)
      .join("\n") + "\n"
);
