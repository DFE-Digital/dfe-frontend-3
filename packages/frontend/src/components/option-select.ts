import { elements, nextId, visibleText } from "./shared.js";

const initialized = new WeakSet<HTMLDetailsElement>();

export function initOptionSelects(root: ParentNode = document): void {
  elements<HTMLDetailsElement>(root, "details[data-dfe-option-select]").forEach((details) => {
    if (initialized.has(details)) {
      return;
    }
    const fieldset = details.querySelector<HTMLFieldSetElement>("fieldset");
    const summary = details.querySelector<HTMLElement>(":scope > summary");
    if (!fieldset || !summary) {
      throw new Error("DfE option selects require a summary and a fieldset.");
    }
    const searchable = details.dataset.dfeSearchable;
    if (searchable !== undefined && searchable !== "true" && searchable !== "false") {
      throw new Error("DfE option-select searchable setting must be 'true' or 'false'.");
    }
    const checkboxes = Array.from(fieldset.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'));
    const items = checkboxes.map((checkbox) => {
      const label = checkbox.labels?.item(0);
      const item = checkbox.closest<HTMLElement>(".govuk-checkboxes__item") ?? label?.parentElement;
      if (!label || !item) {
        throw new Error("DfE option-select checkboxes require a label inside an option item.");
      }
      return { checkbox, label, item };
    });
    const status = document.createElement("p");
    status.className = "dfe-option-select__status govuk-visually-hidden";
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    status.setAttribute("aria-atomic", "true");
    fieldset.after(status);
    let search: HTMLInputElement | undefined;
    if (searchable === "true") {
      search = document.createElement("input");
      search.type = "search";
      search.id = nextId("dfe-option-select-search");
      search.className = "dfe-option-select__search govuk-input";
      const label = document.createElement("label");
      label.htmlFor = search.id;
      label.className = "govuk-label";
      label.textContent = `Search ${visibleText(summary).toLocaleLowerCase()}`;
      details.insertBefore(label, fieldset);
      details.insertBefore(search, fieldset);
    }
    const update = (): void => {
      const query = search?.value.trim().toLocaleLowerCase() ?? "";
      let shown = 0;
      let selected = 0;
      items.forEach(({ checkbox, label, item }) => {
        const matches = visibleText(label).toLocaleLowerCase().includes(query);
        item.hidden = !matches;
        if (matches) shown += 1;
        if (checkbox.checked) selected += 1;
      });
      status.textContent = `${selected} selected. Showing ${shown} of ${items.length} options.`;
      if (search && shown === 0) {
        status.textContent += " No matching options.";
      }
    };
    search?.addEventListener("input", update);
    items.forEach(({ checkbox }) => checkbox.addEventListener("change", update));
    update();
    initialized.add(details);
  });
}
