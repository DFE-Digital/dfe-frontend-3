import { elements } from "./shared.js";

const initialized = new WeakSet<HTMLButtonElement>();

export function initPrintButtons(root: ParentNode = document): void {
  elements<HTMLButtonElement>(root, "button[data-dfe-print]").forEach((button) => {
    if (initialized.has(button)) {
      return;
    }
    button.disabled = false;
    button.addEventListener("click", () => window.print());
    initialized.add(button);
  });
}
