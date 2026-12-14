import { elements, nextId } from "./shared.js";

const initialized = new WeakSet<HTMLDetailsElement>();
const menus = new WeakSet<HTMLElement>();

export function initContextMenus(root: ParentNode = document): void {
  elements<HTMLElement>(root, "[data-dfe-context-menu]").forEach(element => {
    if (isDetails(element)) {
      initDisclosure(element);
    } else {
      initMenu(element);
    }
  });
}

function isDetails(element: HTMLElement): element is HTMLDetailsElement {
  return element.tagName === "DETAILS";
}

function initMenu(root: HTMLElement): void {
  if (menus.has(root)) return;
  const trigger = root.querySelector<HTMLButtonElement>(":scope > button");
  const list = root.querySelector<HTMLElement>(":scope > ul");
  if (!trigger || !list) throw new Error("DfE context menus require a button and action list.");
  list.id ||= nextId("dfe-context-menu");
  const popover = typeof list.showPopover === "function";
  if (popover) list.setAttribute("popover", "manual");
  list.hidden = true;
  trigger.disabled = false;
  trigger.setAttribute("aria-controls", list.id);
  trigger.setAttribute("aria-expanded", "false");
  root.setAttribute("data-dfe-context-menu-enhanced", "");

  const items = (): HTMLElement[] => Array.from(list.querySelectorAll<HTMLElement>(
    'a[href]:not([aria-disabled="true"]), button:not(:disabled):not([aria-disabled="true"])'
  )).filter(item => !item.closest("[hidden]"));
  const isOpen = (): boolean => trigger.getAttribute("aria-expanded") === "true";
  const position = (): void => {
    const rect = trigger.getBoundingClientRect();
    const width = document.documentElement.clientWidth || window.innerWidth;
    const height = document.documentElement.clientHeight || window.innerHeight;
    const above = Math.max(0, rect.top - 12);
    const below = Math.max(0, height - rect.bottom - 12);
    list.style.maxHeight = `${Math.max(44, Math.max(above, below))}px`;
    const box = list.getBoundingClientRect();
    const left = Math.max(8, Math.min(rect.left, width - box.width - 8));
    const top = below >= box.height || below >= above ? rect.bottom + 4 : rect.top - box.height - 4;
    list.style.left = `${left}px`;
    list.style.top = `${Math.max(8, Math.min(top, height - box.height - 8))}px`;
  };
  const close = (restore = false): void => {
    if (!isOpen()) return;
    if (popover && list.matches(":popover-open")) list.hidePopover();
    list.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
    if (restore) trigger.focus();
  };
  const open = (): void => {
    list.hidden = false;
    trigger.setAttribute("aria-expanded", "true");
    if (popover) list.showPopover();
    position();
  };
  trigger.addEventListener("click", () => isOpen() ? close() : open());
  root.addEventListener("keydown", event => {
    if (event.defaultPrevented) return;
    if (event.key === "Escape" && isOpen()) {
      event.preventDefault();
      close(true);
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey || !(event.target instanceof HTMLElement)) return;
    const actions = items();
    if (event.target === trigger && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
      event.preventDefault();
      if (!isOpen()) open();
      const available = items();
      (event.key === "ArrowDown" ? available[0] : available[available.length - 1])?.focus();
    } else if (isOpen() && actions.includes(event.target)) {
      const index = actions.indexOf(event.target);
      const next = event.key === "ArrowDown" ? (index + 1) % actions.length
        : event.key === "ArrowUp" ? (index + actions.length - 1) % actions.length
        : event.key === "Home" ? 0 : event.key === "End" ? actions.length - 1 : -1;
      if (next >= 0) {
        event.preventDefault();
        actions[next]?.focus();
      }
    }
  });
  list.addEventListener("click", event => {
    if (!(event.target instanceof Element)) return;
    const action = event.target.closest("a[href], button");
    if (action && list.contains(action) && !action.matches(':disabled, [aria-disabled="true"]')) {
      close(list.contains(document.activeElement));
    }
  });
  document.addEventListener("pointerdown", event => {
    if (event.target instanceof Node && !root.contains(event.target)) close();
  });
  document.addEventListener("focusin", event => {
    if (event.target instanceof Node && !root.contains(event.target)) close();
  });
  window.addEventListener("resize", () => { if (isOpen()) position(); });
  document.addEventListener("scroll", () => { if (isOpen()) position(); }, true);
  menus.add(root);
}

export function initDisclosure(details: HTMLDetailsElement): void {
  if (initialized.has(details)) {
    return;
  }
  const summary = details.querySelector<HTMLElement>(":scope > summary");
  if (!summary) {
    throw new Error("DfE disclosures require a summary element.");
  }
  document.addEventListener("pointerdown", (event) => {
    if (details.open && event.target instanceof Node && !details.contains(event.target)) {
      details.open = false;
    }
  });
  details.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !event.defaultPrevented && details.open) {
      event.preventDefault();
      details.open = false;
      summary.focus();
    }
  });
  initialized.add(details);
}
