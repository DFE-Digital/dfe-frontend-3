import assert from "node:assert";
import { setInterFont } from "../dist/index.js";

globalThis.document = { documentElement: { dataset: {} } };

setInterFont(true);
assert.strictEqual(document.documentElement.dataset.dfeFont, "inter");

setInterFont(false);
assert.strictEqual(document.documentElement.dataset.dfeFont, "system");
