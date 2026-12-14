const fs = require("node:fs");
const path = require("node:path");

const workspaceRoot = path.resolve(__dirname, "..");
const source = path.join(workspaceRoot, "packages", "frontend", "dist");
const destination = path.join(
  workspaceRoot,
  "src",
  "DfE.Frontend.Razor",
  "wwwroot"
);

function copyDirectory(sourcePath, destinationPath) {
  fs.mkdirSync(destinationPath, { recursive: true });

  for (const entry of fs.readdirSync(sourcePath, { withFileTypes: true })) {
    const currentSource = path.join(sourcePath, entry.name);
    const currentDestination = path.join(destinationPath, entry.name);

    if (entry.isDirectory()) {
      copyDirectory(currentSource, currentDestination);
    } else {
      fs.copyFileSync(currentSource, currentDestination);
    }
  }
}

fs.rmSync(destination, { recursive: true, force: true });
copyDirectory(source, destination);
