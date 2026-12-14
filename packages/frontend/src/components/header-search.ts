interface Suggestion {
  title: string;
  url: string;
  description: string;
}

const initialized = new WeakSet<HTMLFormElement>();
let nextId = 0;

function readSuggestions(value: unknown): Suggestion[] {
  if (!Array.isArray(value) || value.length > 8) {
    throw new TypeError("Search suggestions must be an array of up to eight pages.");
  }
  return value.map((item: unknown) => {
    if (typeof item !== "object" || item === null ||
        !("title" in item) || typeof item.title !== "string" || !item.title.trim() ||
        !("url" in item) || typeof item.url !== "string" || !item.url.trim()) {
      throw new TypeError("Each search suggestion requires a title, URL and optional text description.");
    }
    const description = "description" in item ? item.description : "";
    if (typeof description !== "string") {
      throw new TypeError("Search suggestion descriptions must be text.");
    }
    const url = new URL(item.url, window.location.href);
    if (url.origin !== window.location.origin || url.username || url.password ||
        !["https:", "http:"].includes(url.protocol)) {
      throw new TypeError("Search suggestions must link to pages on this origin.");
    }
    return {
      title: item.title,
      url: url.href,
      description
    };
  });
}

export function initHeaderSearch(root: ParentNode = document): void {
  root.querySelectorAll<HTMLFormElement>("form[data-dfe-search-suggestions]").forEach((form) => {
    if (initialized.has(form)) {
      return;
    }
    const input = form.querySelector<HTMLInputElement>('input[type="search"][name="q"]');
    const endpoint = new URL(form.dataset.dfeSearchSuggestions ?? "", window.location.href);
    if (!input || !form.dataset.dfeSearchSuggestions ||
        endpoint.origin !== window.location.origin || endpoint.hash ||
        !["https:", "http:"].includes(endpoint.protocol)) {
      throw new Error("DfE header search requires a search input and a same-origin suggestions endpoint without a fragment.");
    }

    const list = document.createElement("ul");
    list.id = `dfe-search-suggestions-${++nextId}`;
    list.className = "dfe-header-search__suggestions";
    list.hidden = true;
    list.setAttribute("role", "listbox");
    list.setAttribute("aria-label", "Suggested pages");
    const status = document.createElement("span");
    status.className = "dfe-header-search__status govuk-visually-hidden";
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    status.setAttribute("aria-atomic", "true");
    form.append(list, status);
    input.setAttribute("role", "combobox");
    input.setAttribute("aria-autocomplete", "list");
    input.setAttribute("aria-expanded", "false");
    input.setAttribute("aria-controls", list.id);
    input.setAttribute("autocomplete", "off");

    let suggestions: Suggestion[] = [];
    let activeIndex = -1;
    let timer: number | undefined;
    let request: AbortController | undefined;
    let requestTimer: number | undefined;
    let version = 0;
    let composing = false;

    const close = (): void => {
      list.hidden = true;
      input.setAttribute("aria-expanded", "false");
      input.removeAttribute("aria-activedescendant");
      activeIndex = -1;
      list.querySelectorAll("[aria-selected]").forEach((option) => option.setAttribute("aria-selected", "false"));
      status.textContent = "";
      status.classList.add("govuk-visually-hidden");
    };
    const cancel = (): void => {
      window.clearTimeout(timer);
      window.clearTimeout(requestTimer);
      timer = undefined;
      requestTimer = undefined;
      request?.abort();
      request = undefined;
      version++;
    };
    const setActive = (index: number): void => {
      activeIndex = index;
      Array.from(list.children).forEach((option, optionIndex) => {
        option.setAttribute("aria-selected", String(optionIndex === index));
      });
      const option = list.children[index];
      input.setAttribute("aria-activedescendant", option.id);
      const bounds = option.getBoundingClientRect();
      const listBounds = list.getBoundingClientRect();
      if (bounds.top < listBounds.top) {
        list.scrollTop -= listBounds.top - bounds.top;
      } else if (bounds.bottom > listBounds.bottom) {
        list.scrollTop += bounds.bottom - listBounds.bottom;
      }
    };
    const show = (): void => {
      list.hidden = suggestions.length === 0;
      input.setAttribute("aria-expanded", String(suggestions.length > 0));
    };
    const reportFailure = (error: unknown): void => {
      console.error("DfE header search suggestions failed.", error);
      close();
      status.classList.remove("govuk-visually-hidden");
      status.textContent = "Suggestions are unavailable. You can still search using Enter or the Search button.";
    };
    const load = async (query: string, requestedVersion: number): Promise<void> => {
      const controller = new AbortController();
      request = controller;
      status.textContent = "Loading suggestions.";
      const timeout = window.setTimeout(() => {
        if (request === controller && version === requestedVersion) {
          reportFailure(new Error("Search suggestions timed out."));
          controller.abort();
          request = undefined;
          requestTimer = undefined;
        }
      }, 5000);
      requestTimer = timeout;
      try {
        const url = new URL(endpoint);
        url.searchParams.set("q", query);
        const response = await fetch(url.href, {
          signal: controller.signal,
          credentials: "same-origin",
          cache: "no-store",
          headers: { Accept: "application/json" }
        });
        if (!response.ok) {
          throw new Error(`Search suggestions returned HTTP ${response.status}.`);
        }
        const payload: unknown = await response.json();
        const results = readSuggestions(payload);
        if (version !== requestedVersion || controller.signal.aborted || document.activeElement !== input) {
          return;
        }
        suggestions = results;
        list.replaceChildren();
        suggestions.forEach((suggestion, index) => {
          const option = document.createElement("li");
          option.id = `${list.id}-${index}`;
          option.dataset.index = String(index);
          option.setAttribute("role", "option");
          option.setAttribute("aria-selected", "false");
          const title = document.createElement("span");
          title.className = "dfe-header-search__suggestion-title";
          title.textContent = suggestion.title;
          option.append(title);
          if (suggestion.description) {
            const description = document.createElement("span");
            description.className = "dfe-header-search__suggestion-description";
            description.textContent = suggestion.description;
            option.append(description);
          }
          list.append(option);
        });
        show();
        list.scrollTop = 0;
        status.textContent = suggestions.length
          ? `${suggestions.length} suggested ${suggestions.length === 1 ? "page" : "pages"}. Use the up and down arrow keys to choose a page, then Enter to open it.`
          : "No suggested pages. Press Enter to search.";
      } catch (error: unknown) {
        if (controller.signal.aborted || version !== requestedVersion) {
          return;
        }
        reportFailure(error);
      } finally {
        window.clearTimeout(timeout);
        if (request === controller) {
          request = undefined;
          requestTimer = undefined;
        }
      }
    };
    const schedule = (): void => {
      cancel();
      close();
      suggestions = [];
      list.replaceChildren();
      const query = input.value.trim();
      if (composing || query.length < 2) {
        return;
      }
      if (query.length > 100) {
        status.classList.remove("govuk-visually-hidden");
        status.textContent = "Suggestions support up to 100 characters. You can still search.";
        return;
      }
      const requestedVersion = version;
      timer = window.setTimeout(() => {
        timer = undefined;
        void load(query, requestedVersion);
      }, 200);
    };
    input.addEventListener("input", schedule);
    input.addEventListener("focus", schedule);
    input.addEventListener("blur", () => { cancel(); close(); });
    input.addEventListener("compositionstart", () => { composing = true; cancel(); close(); });
    input.addEventListener("compositionend", () => { composing = false; schedule(); });
    input.addEventListener("keydown", (event) => {
      if (event.isComposing || composing) {
        return;
      }
      if (event.key === "Escape" && (!list.hidden || timer !== undefined || request)) {
        event.preventDefault();
        cancel();
        close();
      } else if ((event.key === "ArrowDown" || event.key === "ArrowUp") && suggestions.length) {
        event.preventDefault();
        show();
        const index = event.key === "ArrowDown"
          ? (activeIndex + 1) % suggestions.length
          : (activeIndex < 0 ? suggestions.length : activeIndex) - 1;
        setActive(index < 0 ? suggestions.length - 1 : index);
      } else if (event.key === "Enter" && !list.hidden && activeIndex >= 0) {
        event.preventDefault();
        window.location.assign(suggestions[activeIndex].url);
        cancel();
        close();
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
      const option = event.target.closest<HTMLElement>('[role="option"]');
      if (option && list.contains(option)) {
        window.location.assign(suggestions[Number(option.dataset.index)].url);
        cancel();
        close();
      }
    });
    form.addEventListener("submit", () => { cancel(); close(); });
    initialized.add(form);
  });
}
