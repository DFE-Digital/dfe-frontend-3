export interface NunjucksEnvironment {
  addFilter(name: string, callback: (value: unknown, ...args: never[]) => unknown): unknown;
}

function options(value: unknown): object {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new TypeError("DfE Frontend macro options must be an object.");
  }
  return value;
}

function requiredText(value: unknown): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new TypeError("DfE Frontend requires a non-empty text value.");
  }
  return value;
}

function optionalText(value: unknown): string {
  if (value === undefined || value === null) {
    return "";
  }
  if (typeof value !== "string") {
    throw new TypeError("DfE Frontend text options must be strings.");
  }
  return value;
}

function url(value: unknown): string {
  const text = requiredText(value);
  if (/[\u0000-\u0020\u007f\\]/.test(text)) {
    throw new TypeError("DfE Frontend URLs must not contain whitespace, control characters or backslashes.");
  }
  if (text.startsWith("/") && !text.startsWith("//")) {
    return text;
  }
  const parsed = new URL(text);
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new TypeError("DfE Frontend URLs must be root-relative or HTTP(S).");
  }
  return text;
}

function boolean(value: unknown): boolean {
  if (typeof value !== "boolean") {
    throw new TypeError("DfE Frontend boolean options must be true or false.");
  }
  return value;
}

function suggestionsUrl(value: unknown): string {
  const text = url(value);
  if (!text.startsWith("/") || text.includes("#")) {
    throw new TypeError("DfE search suggestions require a root-relative URL without a fragment.");
  }
  return text;
}

function headerOptions(value: unknown): object {
  const result = options(value);
  if ("searchSuggestionsUrl" in result && result.searchSuggestionsUrl !== undefined && result.searchSuggestionsUrl !== null &&
      (!("searchAction" in result) || result.searchAction === undefined || result.searchAction === null)) {
    throw new TypeError("DfE search suggestions require a search action.");
  }
  if ("searchIcon" in result && present(result.searchIcon) && boolean(result.searchIcon) &&
      (!("searchAction" in result) || !present(result.searchAction))) {
    throw new TypeError("The header search icon requires a search action.");
  }
  if ("showMenu" in result && present(result.showMenu)) {
    boolean(result.showMenu);
  }
  if ("signInUrl" in result && present(result.signInUrl) && "signOutAction" in result && present(result.signOutAction)) {
    throw new TypeError("Choose sign in or sign out, not both.");
  }
  if ("signOutAction" in result && present(result.signOutAction) &&
      (!("signOutToken" in result) || !present(result.signOutToken))) {
    throw new TypeError("Header sign out requires a service-generated CSRF token.");
  }
  return result;
}

function imageOptions(result: object): void {
  if ("imageSrc" in result && present(result.imageSrc)) {
    if (!("imageAlt" in result) || !present(result.imageAlt)) {
      throw new TypeError("An image requires imageAlt; use an empty string for a decorative image.");
    }
  } else if ("imageAlt" in result && present(result.imageAlt)) {
    throw new TypeError("The imageAlt option requires imageSrc.");
  }
}

function cardOptions(value: unknown): object {
  const result = options(value);
  imageOptions(result);
  if ("fullLink" in result && present(result.fullLink) && boolean(result.fullLink) &&
      (!("href" in result) || !present(result.href))) {
    throw new TypeError("A full-link card requires an href.");
  }
  const header = "header" in result ? result.header : undefined;
  const footer = "footer" in result ? result.footer : undefined;
  for (const text of [header, footer]) {
    if (present(text)) {
      requiredText(text);
    }
  }
  return result;
}

function chipOptions(value: unknown): object {
  const result = options(value);
  const size = "size" in result && result.size !== undefined ? result.size : "standard";
  if (size !== "standard" && size !== "large") {
    throw new TypeError("DfE chip size must be standard or large.");
  }
  imageOptions(result);
  if ("href" in result && present(result.href) && "removeHref" in result && present(result.removeHref)) {
    throw new TypeError("Choose a linked chip or a removable chip, not both.");
  }
  return { ...result, size };
}

function localAction(value: unknown): string {
  const action = url(value);
  if (!action.startsWith("/")) {
    throw new TypeError("Sign out must post to a root-relative service endpoint.");
  }
  return action;
}

function footerLinks(value: unknown): { href: string; text: string }[] {
  if (!Array.isArray(value)) {
    throw new TypeError("DfE Frontend footer links must be an array.");
  }
  return value.map((link: unknown) => {
    if (typeof link !== "object" || link === null || !("href" in link) || !("text" in link)) {
      throw new TypeError("Each DfE Frontend footer link requires href and text.");
    }
    return { href: url(link.href), text: requiredText(link.text) };
  });
}

function present(value: unknown): boolean {
  return value !== undefined && value !== null;
}

function identifier(value: unknown, extra: string): string {
  const text = requiredText(value);
  if (!new RegExp(`^[A-Za-z][A-Za-z0-9_${extra}-]*$`).test(text)) {
    throw new TypeError("DfE Frontend identifiers must start with a letter and use only safe characters.");
  }
  return text;
}

function id(value: unknown): string {
  return identifier(value, "");
}

function optionalId(value: unknown): string {
  return present(value) ? id(value) : "";
}

function fieldName(value: unknown): string {
  return identifier(value, ".");
}

function optionalUrl(value: unknown): string {
  return present(value) ? url(value) : "";
}

function target(value: unknown): string {
  const text = requiredText(value);
  return text.startsWith("#") ? `#${id(text.slice(1))}` : url(text);
}

function headingLevel(value: unknown, minimum: number, maximum: number): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < minimum || value > maximum) {
    throw new TypeError(`DfE Frontend heading levels must be whole numbers from ${minimum} to ${maximum}.`);
  }
  return value;
}

const variants = ["grey", "blue", "green", "amber", "yellow", "red"];

function variant(value: unknown): string {
  if (!present(value)) {
    return "";
  }
  if (typeof value !== "string" || !variants.includes(value)) {
    throw new TypeError("DfE badge variants must be grey, blue, green, amber, yellow or red.");
  }
  return value;
}

function getMethod(value: unknown): string {
  if (typeof value !== "string" || value.toLowerCase() !== "get") {
    throw new TypeError("DfE filters only support the GET method.");
  }
  return "get";
}

function progress(value: unknown): {
  value: number; max: number; colour: string; size: string; striped: boolean;
  animated: boolean; indeterminate: boolean; valueText: boolean; text: string;
} {
  const source = options(value);
  const max = "max" in source && present(source.max) ? source.max : 100;
  const current = "value" in source && present(source.value) ? source.value : 0;
  if (typeof max !== "number" || typeof current !== "number" || !Number.isFinite(max) || !Number.isFinite(current) ||
      max <= 0 || current < 0 || current > max) {
    throw new TypeError("DfE progress max must be greater than 0 and value must be between 0 and max.");
  }
  const colour = "colour" in source && present(source.colour) ? requiredText(source.colour) : "";
  const size = "size" in source && source.size !== undefined ? source.size : "normal";
  if (typeof colour !== "string" || (colour !== "" && !["blue", "green", "yellow", "red", "purple", "grey"].includes(colour))) {
    throw new TypeError("DfE progress colour must be blue, green, yellow, red, purple or grey.");
  }
  if (typeof size !== "string" || !["small", "normal", "large"].includes(size)) {
    throw new TypeError("DfE progress size must be small, normal or large.");
  }
  const striped = "striped" in source && source.striped !== undefined ? boolean(source.striped) : false;
  const animated = "animated" in source && source.animated !== undefined ? boolean(source.animated) : false;
  const indeterminate = "indeterminate" in source && source.indeterminate !== undefined ? boolean(source.indeterminate) : false;
  const showPercentage = "showPercentage" in source && source.showPercentage !== undefined ? boolean(source.showPercentage) : false;
  if (indeterminate && (current !== 0 || showPercentage)) {
    throw new TypeError("Indeterminate progress cannot have a known value or show a percentage.");
  }
  const suppliedText = "text" in source ? source.text : undefined;
  const customText = present(suppliedText);
  const text = customText ? requiredText(suppliedText)
    : indeterminate ? "In progress"
    : showPercentage ? `${Math.round(current / max * 100)}%`
    : `${current} of ${max}`;
  return { value: current, max, colour, size, striped: striped || animated, animated,
    indeterminate, valueText: customText || showPercentage || indeterminate, text };
}

function stepOptions(value: unknown): object {
  const source = options(value);
  const status = "status" in source && source.status !== undefined ? source.status : "pending";
  const labels = { complete: "Complete", current: "In progress", pending: "Not started", error: "Needs attention" };
  if (status !== "complete" && status !== "current" && status !== "pending" && status !== "error") {
    throw new TypeError("DfE step status must be complete, current, pending or error.");
  }
  const customText = "statusText" in source ? source.statusText : undefined;
  if ("description" in source && present(source.description)) {
    requiredText(source.description);
  }
  return { ...source, status, statusText: present(customText) ? requiredText(customText) : labels[status] };
}

export function configureNunjucks<T extends NunjucksEnvironment>(environment: T): T {
  environment.addFilter("dfeOptions", options);
  environment.addFilter("dfeHeaderOptions", headerOptions);
  environment.addFilter("dfeCardOptions", cardOptions);
  environment.addFilter("dfeChipOptions", chipOptions);
  environment.addFilter("dfeLocalAction", localAction);
  environment.addFilter("dfeRequiredText", requiredText);
  environment.addFilter("dfeOptionalText", optionalText);
  environment.addFilter("dfeUrl", url);
  environment.addFilter("dfeSuggestionsUrl", suggestionsUrl);
  environment.addFilter("dfeBoolean", boolean);
  environment.addFilter("dfeFooterLinks", footerLinks);
  environment.addFilter("dfeId", id);
  environment.addFilter("dfeName", fieldName);
  environment.addFilter("dfeOptionalId", optionalId);
  environment.addFilter("dfeOptionalUrl", optionalUrl);
  environment.addFilter("dfeTarget", target);
  environment.addFilter("dfeHeadingLevel", headingLevel as (value: unknown, ...args: never[]) => unknown);
  environment.addFilter("dfeVariant", variant);
  environment.addFilter("dfeGetMethod", getMethod);
  environment.addFilter("dfeModalOptions", (value: unknown, caller?: unknown) => {
    const source = options(value);
    const position = "position" in source && present(source.position) ? source.position : "middle";
    const size = "size" in source && present(source.size) ? source.size : "medium";
    if (typeof position !== "string" || !["bottom", "top", "middle"].includes(position)) {
      throw new TypeError("DfE modal position must be bottom, top or middle.");
    }
    if (typeof size !== "string" || !["small", "medium", "large"].includes(size)) {
      throw new TypeError("DfE modal size must be small, medium or large.");
    }
    const customFooter = "customFooter" in source && present(source.customFooter) ? boolean(source.customFooter) : false;
    if (customFooter && typeof caller !== "function") {
      throw new TypeError("A custom modal footer requires a caller with body and footer slots.");
    }
    return { ...source, position, size, customFooter };
  });
  environment.addFilter("dfeProgress", progress);
  environment.addFilter("dfeStepOptions", stepOptions);
  environment.addFilter("dfeOptionalTarget", (value: unknown) => present(value) ? target(value) : "");
  return environment;
}
