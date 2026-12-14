import { initDisclosure } from "./context-menu.js";

const initialized = new WeakSet<HTMLDetailsElement>();

export function initHeaders(root: ParentNode = document): void {
  root.querySelectorAll<HTMLDetailsElement>("details[data-dfe-header-disclosure]").forEach((details) => {
    if (initialized.has(details)) {
      return;
    }
    initDisclosure(details);
    const closeOthers = (): void => {
      details.closest("header")?.querySelectorAll<HTMLDetailsElement>("details[data-dfe-header-disclosure]")
        .forEach((other) => {
          if (other !== details) {
            other.open = false;
          }
        });
    };
    const summary = details.querySelector<HTMLElement>(":scope > summary");
    details.addEventListener("click", (event) => {
      if (!event.defaultPrevented && !details.open && event.target instanceof Node && summary?.contains(event.target)) {
        closeOthers();
      }
    });
    details.addEventListener("toggle", () => {
      if (details.open) {
        closeOthers();
      }
    });
    initialized.add(details);
  });
}
