import { elements } from "./shared.js";

const initialized = new WeakSet<HTMLAnchorElement>();

export function initBackToTop(root: ParentNode = document): void {
  elements<HTMLAnchorElement>(root, "a[data-dfe-back-to-top]").forEach((link) => {
    if (initialized.has(link)) {
      return;
    }
    const hash = new URL(link.href, document.baseURI).hash;
    if (!hash) {
      throw new Error("DfE back-to-top links require a fragment target.");
    }
    let target: HTMLElement | null;
    try {
      target = document.getElementById(decodeURIComponent(hash.slice(1)));
    } catch (error) {
      throw new Error(`DfE back-to-top link has an invalid fragment: ${hash}`);
    }
    if (!target) {
      throw new Error(`DfE back-to-top target does not exist: ${hash}`);
    }
    if (link.classList.contains("dfe-back-to-top--fixed")) {
      const updateVisibility = (): void => {
        let scroller: HTMLElement | null = target;
        while (scroller && scroller !== document.body && scroller !== document.documentElement) {
          if (["auto", "scroll", "overlay"].includes(window.getComputedStyle(scroller).overflowY) &&
              (scroller.scrollHeight > scroller.clientHeight || scroller.scrollTop > 0)) {
            break;
          }
          scroller = scroller.parentElement;
        }
        if (scroller === document.body || scroller === document.documentElement) {
          scroller = null;
        }
        const viewportTop = scroller?.getBoundingClientRect().top ?? 0;
        const distance = scroller === target ? target.scrollTop : viewportTop - target.getBoundingClientRect().top;
        link.hidden = distance < 240 && document.activeElement !== link;
      };
      document.addEventListener("scroll", updateVisibility, { capture: true, passive: true });
      window.addEventListener("resize", updateVisibility);
      link.addEventListener("blur", updateVisibility);
      updateVisibility();
    }
    link.addEventListener("click", (event) => {
      if (event.defaultPrevented || event.button !== 0 ||
          event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      if (target.scrollTop > 0) {
        target.scrollTop = 0;
      }
      window.setTimeout(() => {
        if (!target.hasAttribute("tabindex")) {
          target.setAttribute("tabindex", "-1");
        }
        target.focus({ preventScroll: true });
      }, 0);
    });
    initialized.add(link);
  });
}
