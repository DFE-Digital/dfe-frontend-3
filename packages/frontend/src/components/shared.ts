export function elements<T extends Element>(root: ParentNode, selector: string): T[] {
  const matches: T[] = [];
  if (root instanceof Element && root.matches(selector)) {
    matches.push(root as T);
  }
  matches.push(...Array.from(root.querySelectorAll<T>(selector)));
  return matches;
}

let generatedId = 0;

export function nextId(prefix: string): string {
  let id = "";
  do {
    generatedId += 1;
    id = `${prefix}-${generatedId}`;
  } while (typeof document !== "undefined" && document.getElementById(id));
  return id;
}

export function visibleText(element: Element): string {
  const clone = element.cloneNode(true) as Element;
  clone.querySelectorAll("[hidden], [aria-hidden='true'], .govuk-visually-hidden").forEach((hidden) => hidden.remove());
  return (clone.textContent ?? "").replace(/\s+/g, " ").trim();
}

export function report(message: string, error?: Error): void {
  if (error) {
    console.error(message, error);
  } else {
    console.error(message);
  }
}
