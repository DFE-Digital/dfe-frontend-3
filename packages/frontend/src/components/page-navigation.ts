const initialized = new WeakSet<HTMLElement>();
const overflowInitialized = new WeakMap<HTMLElement, () => void>();

function initNavigationOverflow(navigation: HTMLElement): () => void {
  const existing = overflowInitialized.get(navigation);
  if (existing) {
    return existing;
  }
  const list = navigation.querySelector<HTMLUListElement>(":scope > ul");
  if (!list) {
    throw new Error("DfE navigation requires a list of links.");
  }
  const items = Array.from(list.querySelectorAll<HTMLLIElement>(":scope > li"));
  const overflow = document.createElement("li");
  overflow.className = "dfe-page-navigation__overflow";
  overflow.hidden = true;
  const details = document.createElement("details");
  const summary = document.createElement("summary");
  summary.className = "govuk-link";
  summary.textContent = "More";
  const menu = document.createElement("ul");
  details.append(summary, menu);
  overflow.append(details);
  list.append(overflow);
  navigation.classList.add("dfe-page-navigation--enhanced");

  const update = (): void => {
    if (list.clientWidth === 0) {
      return;
    }
    const focused = document.activeElement;
    for (let index = 0; index < items.length; index++) {
      if (list.children[index] !== items[index]) {
        list.insertBefore(items[index], list.children[index] ?? overflow);
      }
    }
    overflow.hidden = true;
    const style = getComputedStyle(list);
    const available = list.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const gap = parseFloat(style.columnGap) || 0;
    const widths = items.map((item) => item.getBoundingClientRect().width);
    if (widths.reduce((sum, width) => sum + width, 0) + gap * Math.max(0, items.length - 1) > available) {
      overflow.hidden = false;
      const remaining = available - overflow.getBoundingClientRect().width;
      let used = 0;
      let visible = 0;
      while (visible < items.length && used + widths[visible] + gap <= remaining) {
        used += widths[visible] + gap;
        visible++;
      }
      items.slice(visible).forEach((item) => menu.append(item));
    } else {
      details.open = false;
    }
    if (focused instanceof HTMLElement && navigation.contains(focused)) {
      if (menu.contains(focused)) {
        details.open = true;
      }
      if (focused === summary && overflow.hidden) {
        items[0]?.querySelector<HTMLAnchorElement>("a")?.focus({ preventScroll: true });
      } else {
        focused.focus({ preventScroll: true });
      }
    }
  };
  let scheduled = false;
  const schedule = (): void => {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(() => {
        scheduled = false;
        update();
      });
    }
  };
  const observer = new ResizeObserver(schedule);
  observer.observe(navigation);
  window.addEventListener("resize", schedule, { passive: true });
  document.fonts?.ready.then(schedule);
  document.fonts?.addEventListener("loadingdone", schedule);
  navigation.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && details.open) {
      event.preventDefault();
      details.open = false;
      summary.focus();
    }
  });
  document.addEventListener("pointerdown", (event) => {
    if (event.target instanceof Node && !details.contains(event.target)) {
      details.open = false;
    }
  });
  menu.addEventListener("click", (event) => {
    if (!event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey &&
        !event.shiftKey && !event.altKey && event.target instanceof Element && event.target.closest("a")) {
      details.open = false;
    }
  });
  overflowInitialized.set(navigation, update);
  update();
  return update;
}

export function initSubNavigation(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>("[data-dfe-sub-navigation]").forEach(initNavigationOverflow);
}

export function initPageNavigation(root: ParentNode = document, scrollContainer?: HTMLElement): void {
  root.querySelectorAll<HTMLElement>("[data-dfe-page-navigation]").forEach((navigation) => {
    if (initialized.has(navigation)) {
      return;
    }

    const container = navigation.parentElement;
    const entries = Array.from(navigation.querySelectorAll<HTMLAnchorElement>('a[href^="#"]'))
      .map((link) => {
        const target = document.getElementById(decodeURIComponent(link.hash.slice(1)));
        if (!target) {
          throw new Error(`DfE page navigation target does not exist: ${link.hash}`);
        }
        return { link, target };
      });

    if (!container || entries.length === 0) {
      throw new Error("DfE page navigation requires a container and section links.");
    }
    const updateOverflow = initNavigationOverflow(navigation);

    let currentLink: HTMLAnchorElement | undefined;
    const updateCurrent = (): void => {
      const threshold = navigation.getBoundingClientRect().bottom + 24;
      let current = entries[0];
      for (const entry of entries) {
        if (entry.target.getBoundingClientRect().top <= threshold) {
          current = entry;
        }
      }
      const scroller = scrollContainer &&
        ["auto", "scroll"].includes(getComputedStyle(scrollContainer).overflowY)
        ? scrollContainer
        : undefined;
      const scrollTop = scroller ? scroller.scrollTop : window.scrollY;
      const viewportHeight = scroller ? scroller.clientHeight : window.innerHeight;
      const scrollHeight = scroller ? scroller.scrollHeight : document.documentElement.scrollHeight;
      if (scrollTop > 0 && scrollTop + viewportHeight >= scrollHeight - 2) {
        current = entries[entries.length - 1];
      }
      const changed = currentLink !== current.link;
      if (changed) {
        const list = current.link.closest("ul");
        if (list) {
          const itemBounds = current.link.getBoundingClientRect();
          const listBounds = list.getBoundingClientRect();
          if (itemBounds.left < listBounds.left) {
            list.scrollLeft -= listBounds.left - itemBounds.left + 4;
          } else if (itemBounds.right > listBounds.right) {
            list.scrollLeft += itemBounds.right - listBounds.right + 4;
          }
        }
        currentLink = current.link;
      }
      for (const entry of entries) {
        if (entry === current) {
          entry.link.setAttribute("aria-current", "location");
        } else {
          entry.link.removeAttribute("aria-current");
        }
      }
      if (changed) {
        updateOverflow();
      }
    };

    let scheduled = false;
    const scheduleUpdate = (): void => {
      if (!scheduled) {
        scheduled = true;
        requestAnimationFrame(() => {
          scheduled = false;
          updateCurrent();
        });
      }
    };

    const resize = new ResizeObserver(() => {
      container.style.setProperty("--dfe-page-navigation-height", `${navigation.getBoundingClientRect().height}px`);
      scheduleUpdate();
    });
    resize.observe(navigation);
    if (scrollContainer) {
      resize.observe(scrollContainer);
      scrollContainer.addEventListener("scroll", scheduleUpdate, { passive: true });
    }

    for (const { link, target } of entries) {
      link.addEventListener("click", (event) => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
          return;
        }
        if (!target.hasAttribute("tabindex")) {
          target.setAttribute("tabindex", "-1");
        }
        target.focus({ preventScroll: true });
      });
    }

    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });
    window.addEventListener("hashchange", scheduleUpdate);
    initialized.add(navigation);
    updateCurrent();
  });
}
