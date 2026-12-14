import { elements, visibleText } from "./shared.js";

const initialized = new WeakSet<HTMLOListElement>();

interface ReorderItem {
  element: HTMLLIElement;
  value: string;
  label: string;
  up: HTMLButtonElement;
  down: HTMLButtonElement;
  handle: HTMLButtonElement;
  input: HTMLInputElement;
}

function iconButton(icon: string, label: string, extraClass: string): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `dfe-reorderable-list__button${extraClass}`;
  button.setAttribute("aria-label", label);
  const glyph = document.createElement("span");
  glyph.className = "material-symbols-outlined";
  glyph.setAttribute("aria-hidden", "true");
  glyph.textContent = icon;
  button.append(glyph);
  return button;
}

export function initReorderableLists(root: ParentNode = document): void {
  elements<HTMLOListElement>(root, "ol[data-dfe-reorderable]").forEach((list) => {
    if (initialized.has(list)) {
      return;
    }
    const name = list.dataset.dfeOrderName?.trim();
    if (!name) {
      throw new Error("DfE reorderable lists require data-dfe-order-name.");
    }
    const sourceItems = elements<HTMLLIElement>(list, "li[data-dfe-reorder-item]");
    if (sourceItems.length === 0 || sourceItems.some((item) => item.parentElement !== list)) {
      throw new Error("DfE reorderable lists require direct list items.");
    }
    const seen = new Set<string>();
    const items: ReorderItem[] = sourceItems.map((item) => {
      const value = item.dataset.dfeValue;
      const labelElement = item.querySelector<HTMLElement>("[data-dfe-reorder-label]");
      const label = labelElement ? visibleText(labelElement) : "";
      if (!value || seen.has(value) || !label) {
        throw new Error("Each DfE reorder item requires a unique value and visible label.");
      }
      seen.add(value);
      const up = iconButton("arrow_upward", `Move up: ${label}`, "");
      const down = iconButton("arrow_downward", `Move down: ${label}`, "");
      const handle = iconButton("drag_handle", `Drag: ${label}`, " dfe-reorderable-list__handle");
      handle.draggable = true;
      const controls = document.createElement("div");
      controls.className = "dfe-reorderable-list__controls";
      controls.append(up, down, handle);
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = name;
      input.value = value;
      input.dataset.dfeReorderInput = "";
      item.append(controls, input);
      return { element: item, value, label, up, down, handle, input };
    });
    const status = document.createElement("p");
    status.className = "dfe-reorderable-list__status govuk-visually-hidden";
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    status.setAttribute("aria-atomic", "true");
    list.after(status);
    let dragged: ReorderItem | undefined;

    const currentItems = (): ReorderItem[] =>
      Array.from(list.children)
        .map((element) => items.find((item) => item.element === element))
        .filter((item): item is ReorderItem => item !== undefined);
    const announcePosition = (item: ReorderItem, action: string): void => {
      const position = currentItems().indexOf(item) + 1;
      status.textContent = `${action} ${item.label}. Position ${position} of ${items.length}.`;
    };
    const refresh = (): void => {
      const ordered = currentItems();
      ordered.forEach((item, index) => {
        item.up.setAttribute("aria-disabled", String(index === 0));
        item.down.setAttribute("aria-disabled", String(index === ordered.length - 1));
        item.input.value = item.value;
      });
    };
    const move = (item: ReorderItem, direction: -1 | 1, focus: HTMLElement): void => {
      const ordered = currentItems();
      const index = ordered.indexOf(item);
      const next = index + direction;
      if (next < 0 || next >= ordered.length) {
        status.textContent = `${item.label} is already ${direction < 0 ? "first" : "last"}.`;
        focus.focus({ preventScroll: true });
        return;
      }
      if (direction < 0) {
        list.insertBefore(item.element, ordered[next].element);
      } else {
        list.insertBefore(ordered[next].element, item.element);
      }
      refresh();
      announcePosition(item, "Moved");
      focus.focus({ preventScroll: true });
    };

    items.forEach((item) => {
      item.up.addEventListener("click", () => move(item, -1, item.up));
      item.down.addEventListener("click", () => move(item, 1, item.down));
      item.handle.addEventListener("dragstart", (event) => {
        dragged = item;
        item.element.dataset.dfeDragging = "true";
        if (event.dataTransfer) {
          event.dataTransfer.effectAllowed = "move";
          event.dataTransfer.setData("text/plain", item.value);
        }
      });
      item.handle.addEventListener("dragend", () => {
        delete item.element.dataset.dfeDragging;
        dragged = undefined;
      });
      item.element.addEventListener("dragover", (event) => {
        if (dragged && dragged !== item) {
          event.preventDefault();
          if (event.dataTransfer) {
            event.dataTransfer.dropEffect = "move";
          }
        }
      });
      item.element.addEventListener("drop", (event) => {
        if (!dragged || dragged === item) {
          return;
        }
        event.preventDefault();
        const source = dragged;
        delete source.element.dataset.dfeDragging;
        const ordered = currentItems();
        if (ordered.indexOf(source) < ordered.indexOf(item)) {
          item.element.after(source.element);
        } else {
          item.element.before(source.element);
        }
        dragged = undefined;
        refresh();
        announcePosition(source, "Moved");
        source.handle.focus({ preventScroll: true });
      });
    });
    refresh();
    initialized.add(list);
  });
}
