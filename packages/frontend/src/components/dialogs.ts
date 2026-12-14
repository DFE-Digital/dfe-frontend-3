import { elements } from "./shared.js";

const initialized = new WeakSet<HTMLDialogElement>();
const boundTriggers = new WeakSet<HTMLButtonElement>();
const openers = new WeakMap<HTMLDialogElement, HTMLElement>();
const modalDialogs = new WeakSet<HTMLDialogElement>();

export function initDialogs(root: ParentNode = document): void {
  const dialogs = elements<HTMLDialogElement>(root, "dialog[data-dfe-dialog]");
  const dialogById = new Map<string, HTMLDialogElement>();
  dialogs.forEach((dialog) => {
    if (!dialog.id || dialogById.has(dialog.id)) {
      throw new Error("DfE dialogs require unique, non-empty IDs.");
    }
    dialogById.set(dialog.id, dialog);
  });
  const triggers = elements<HTMLButtonElement>(root, "button[data-dfe-dialog-open]");
  const resolvedTriggers = triggers.map((trigger) => {
    const targetId = trigger.dataset.dfeDialogOpen;
    const target = targetId ? document.getElementById(targetId) : null;
    if (!(target instanceof HTMLDialogElement) || !target.matches("[data-dfe-dialog]")) {
      throw new Error(`DfE dialog trigger target does not exist or is not a DfE dialog: ${targetId ?? ""}`);
    }
    return { trigger, dialog: target };
  });
  const closeButtons = elements<HTMLButtonElement>(root, "button[data-dfe-dialog-close]");

  dialogs.forEach((dialog) => {
    if (initialized.has(dialog)) {
      return;
    }
    const labelId = dialog.getAttribute("aria-labelledby");
    if (!labelId || !document.getElementById(labelId)) {
      throw new Error(`DfE dialog ${dialog.id} requires an existing aria-labelledby title.`);
    }
    if (dialog.open) {
      dialog.close();
    }
    dialog.addEventListener("close", () => {
      modalDialogs.delete(dialog);
      const opener = openers.get(dialog);
      openers.delete(dialog);
      opener?.focus({ preventScroll: true });
    });
    dialog.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || event.defaultPrevented || !dialog.open || !modalDialogs.has(dialog)) {
        return;
      }
      event.preventDefault();
      const requestClose = (dialog as HTMLDialogElement & { requestClose?: () => void }).requestClose;
      if (typeof requestClose === "function") {
        requestClose.call(dialog);
        return;
      }
      const cancel = new Event("cancel", { cancelable: true });
      if (dialog.dispatchEvent(cancel) && dialog.open) {
        dialog.close();
      }
    });
    const ownedCloseButtons = closeButtons.filter((button) => button.closest("dialog") === dialog);
    ownedCloseButtons.forEach((button) => {
      button.disabled = false;
      button.addEventListener("click", () => {
        if (dialog.open) {
          dialog.close();
        }
      });
    });
    initialized.add(dialog);
  });

  resolvedTriggers.forEach(({ trigger, dialog }) => {
    if (boundTriggers.has(trigger)) {
      return;
    }
    trigger.disabled = false;
    trigger.addEventListener("click", () => {
      if (dialog.open) {
        return;
      }
      if (typeof dialog.showModal !== "function") {
        throw new Error("This browser does not support native modal dialogs.");
      }
      openers.set(dialog, trigger);
      try {
        dialog.showModal();
        modalDialogs.add(dialog);
      } catch (error) {
        openers.delete(dialog);
        throw error;
      }
    });
    boundTriggers.add(trigger);
  });
}
