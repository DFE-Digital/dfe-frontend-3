import { elements, nextId, visibleText } from "./shared.js";

interface Choice {
  option: HTMLOptionElement;
  label: string;
}

const initialized = new WeakSet<HTMLSelectElement>();

export function initAutocomplete(root: ParentNode = document): void {
  elements<HTMLSelectElement>(root, "select[data-dfe-autocomplete]").forEach((select) => {
    if (initialized.has(select)) {
      return;
    }
    if (!select.id) {
      select.id = nextId("dfe-autocomplete");
    }
    const choices: Choice[] = Array.from(select.options)
      .filter((option) => option.value !== "" && !option.disabled && !option.parentElement?.matches("optgroup[disabled]"))
      .map((option) => ({ option, label: visibleText(option) }));
    if (choices.some((choice) => !choice.label)) {
      throw new Error("DfE autocomplete options require visible labels.");
    }
    const input = document.createElement("input");
    input.type = "text";
    input.id = select.id;
    input.className = "dfe-autocomplete__input govuk-input";
    input.autocomplete = "off";
    input.setAttribute("role", "combobox");
    input.setAttribute("aria-autocomplete", "list");
    input.setAttribute("aria-expanded", "false");
    input.required = select.required;
    const originalId = select.id;
    select.id = `${originalId}-select`;
    const list = document.createElement("ul");
    list.id = nextId("dfe-autocomplete-listbox");
    list.className = "dfe-autocomplete__listbox";
    list.setAttribute("role", "listbox");
    list.hidden = true;
    input.setAttribute("aria-controls", list.id);
    const status = document.createElement("p");
    status.className = "dfe-autocomplete__status govuk-visually-hidden";
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    status.setAttribute("aria-atomic", "true");
    const wrapper = document.createElement("div");
    wrapper.className = "dfe-autocomplete";
    select.before(wrapper);
    wrapper.append(input, list, status);
    select.hidden = true;
    select.required = false;

    let activeIndex = -1;
    let filtered: Choice[] = [];
    let committedValue = select.value;
    const committedChoice = (): Choice | undefined =>
      choices.find((choice) => choice.option.value === committedValue);
    const setValidity = (): void => {
      const current = committedChoice();
      const valid = current !== undefined && select.value === committedValue && input.value === current.label;
      input.setCustomValidity(!valid && (input.required || input.value.length > 0)
        ? "Choose an option from the list."
        : "");
    };
    const close = (restoreCommitted: boolean): void => {
      list.hidden = true;
      input.setAttribute("aria-expanded", "false");
      input.removeAttribute("aria-activedescendant");
      list.replaceChildren();
      activeIndex = -1;
      if (restoreCommitted) {
        select.value = committedValue;
        input.value = committedChoice()?.label ?? "";
      }
      setValidity();
    };
    const choose = (choice: Choice): void => {
      committedValue = choice.option.value;
      select.value = choice.option.value;
      input.value = choice.label;
      setValidity();
      input.focus({ preventScroll: true });
      close(false);
      status.textContent = `${choice.label} selected.`;
      select.dispatchEvent(new Event("change", { bubbles: true }));
    };
    const setActive = (index: number): void => {
      activeIndex = index;
      Array.from(list.children).forEach((item, itemIndex) => {
        item.setAttribute("aria-selected", String(itemIndex === activeIndex));
      });
      const option = list.children.item(index);
      if (option instanceof HTMLElement) {
        input.setAttribute("aria-activedescendant", option.id);
      }
    };
    const renderOptions = (): void => {
      const query = input.value.trim().toLocaleLowerCase();
      filtered = choices.filter((choice) => choice.label.toLocaleLowerCase().includes(query));
      list.replaceChildren();
      filtered.forEach((choice, index) => {
        const option = document.createElement("li");
        option.id = `${list.id}-${index}`;
        option.className = "dfe-autocomplete__option";
        option.setAttribute("role", "option");
        option.setAttribute("aria-selected", "false");
        option.textContent = choice.label;
        list.append(option);
      });
      list.hidden = filtered.length === 0;
      input.setAttribute("aria-expanded", String(filtered.length > 0));
      activeIndex = -1;
      input.removeAttribute("aria-activedescendant");
      status.textContent = filtered.length
        ? `${filtered.length} ${filtered.length === 1 ? "option" : "options"} available. Use the up and down arrow keys to choose.`
        : "No matching options.";
    };

    input.value = committedChoice()?.label ?? "";
    setValidity();
    input.addEventListener("input", () => {
      const emptyOptionIndex = Array.from(select.options).findIndex((option) => option.value === "");
      select.selectedIndex = emptyOptionIndex;
      setValidity();
      renderOptions();
    });
    input.addEventListener("focus", () => {
      renderOptions();
    });
    input.addEventListener("blur", () => {
      close(false);
      setValidity();
    });
    input.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !list.hidden) {
        event.preventDefault();
        close(true);
      } else if ((event.key === "ArrowDown" || event.key === "ArrowUp") && filtered.length > 0) {
        event.preventDefault();
        if (list.hidden) {
          renderOptions();
        }
        setActive(event.key === "ArrowDown"
          ? (activeIndex + 1) % filtered.length
          : (activeIndex < 1 ? filtered.length - 1 : activeIndex - 1));
      } else if (event.key === "Enter" && !list.hidden && activeIndex >= 0) {
        event.preventDefault();
        choose(filtered[activeIndex]);
      }
    });
    list.addEventListener("pointerdown", (event) => {
      if (event.target instanceof Element && event.target.closest('[role="option"]')) {
        event.preventDefault();
      }
    });
    list.addEventListener("click", (event) => {
      if (!(event.target instanceof Element)) {
        return;
      }
      const option = event.target.closest('[role="option"]');
      if (!option || !list.contains(option)) {
        return;
      }
      const index = Array.from(list.children).indexOf(option);
      if (index >= 0 && filtered[index]) {
        choose(filtered[index]);
      }
    });
    const form = select.form;
    form?.addEventListener("reset", () => {
      window.setTimeout(() => {
        committedValue = select.value;
        input.value = committedChoice()?.label ?? "";
        close(false);
        status.textContent = "";
      }, 0);
    });
    initialized.add(select);
  });
}
