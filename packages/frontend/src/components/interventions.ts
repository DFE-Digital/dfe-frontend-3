import { elements } from "./shared.js";

const initialized = new WeakSet<HTMLElement>();

export function initInterventions(root: ParentNode = document): void {
  elements<HTMLElement>(root, "[data-dfe-intervention]").forEach((panel) => {
    if (initialized.has(panel)) {
      return;
    }
    const dismiss = panel.querySelector<HTMLButtonElement>("button[data-dfe-intervention-dismiss]");
    if (!dismiss) {
      throw new Error("DfE interventions require a dismiss button.");
    }
    const focusId = panel.dataset.dfeInterventionFocus ?? dismiss.dataset.dfeInterventionFocus;
    const focusTarget = focusId
      ? document.getElementById(focusId)
      : panel.nextElementSibling instanceof HTMLElement
        ? panel.nextElementSibling
        : null;
    if (focusId && !focusTarget) {
      throw new Error(`DfE intervention focus target does not exist: ${focusId}`);
    }
    if (!focusId && !(focusTarget instanceof HTMLElement && /^H[1-6]$/.test(focusTarget.tagName))) {
      throw new Error("DfE interventions require a following heading or data-dfe-intervention-focus target.");
    }
    dismiss.disabled = false;
    dismiss.addEventListener("click", () => {
      panel.hidden = true;
      if (focusTarget instanceof HTMLElement) {
        if (!focusTarget.hasAttribute("tabindex")) {
          focusTarget.setAttribute("tabindex", "-1");
        }
        focusTarget.focus({ preventScroll: true });
      }
    });
    initialized.add(panel);
  });
}
