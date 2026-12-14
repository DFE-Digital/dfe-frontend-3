import assert from "node:assert";
import fs from "node:fs";

const stylesheet = fs.readFileSync(new URL("../dist/dfe-frontend.css", import.meta.url), "utf8");

assert.doesNotMatch(
  stylesheet,
  /\.govuk-header(?:[^\w-]|__)/,
  "DfE Frontend must use the upstream GOV.UK header styles, not override them."
);
