import { strict as assert } from "node:assert";
import { JSDOM } from "jsdom";
import { initHeaderSearch } from "dfe-frontend3";

const wait = (milliseconds = 250) => new Promise((resolve) => setTimeout(resolve, milliseconds));
const response = (results) => ({ ok: true, json: async () => results });
const pages = [
  { title: "DfE Footer", url: "/footer", description: "Footer guidance." },
  { title: "DfE Header", url: "/header", description: "Header guidance." }
];

async function check(run) {
  const dom = new JSDOM(`<form class="dfe-header-search" method="get" action="/search"
    data-dfe-search-suggestions="/search/suggestions"><label>Search
    <input type="search" name="q"></label><button type="submit">Search</button></form>`,
  { url: "https://service.test/" });
  const navigations = [];
  Object.defineProperty(dom.window, "location", {
    value: { href: "https://service.test/", origin: "https://service.test", assign: (url) => navigations.push(url) }
  });
  global.window = dom.window;
  global.document = dom.window.document;
  global.Element = dom.window.Element;
  global.AbortController = dom.window.AbortController;
  const calls = [];
  global.fetch = async (url, options) => {
    calls.push({ url, options });
    return response(pages);
  };
  const errors = [];
  const originalError = console.error;
  console.error = (_, error) => errors.push(error);
  const form = document.querySelector("form");
  const input = form.querySelector("input");
  const type = (value) => {
    input.value = value;
    input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
  };
  const key = (value) => input.dispatchEvent(new dom.window.KeyboardEvent("keydown",
    { key: value, bubbles: true, cancelable: true }));
  try {
    await run({ dom, form, input, type, key, calls, errors, navigations });
  } finally {
    console.error = originalError;
    dom.window.close();
  }
}

await check(async ({ form, input, type, key, calls, navigations, dom }) => {
  initHeaderSearch();
  initHeaderSearch();
  input.focus();
  type("fo");
  type("foo");
  type("foot");
  await wait();
  const list = form.querySelector('[role="listbox"]');
  assert.equal(form.querySelectorAll('[role="listbox"]').length, 1);
  assert.equal(calls.length, 1);
  assert.equal(new URL(calls[0].url).searchParams.get("q"), "foot");
  assert.equal(calls[0].options.credentials, "same-origin");
  assert.equal(input.getAttribute("aria-controls"), list.id);
  assert.equal(input.getAttribute("aria-expanded"), "true");
  list.scrollTop = 42;
  type("foot");
  await wait();
  assert.equal(list.scrollTop, 0);
  assert.equal(key("Enter"), true);
  assert.equal(key("ArrowDown"), false);
  assert.equal(input.getAttribute("aria-activedescendant"), list.children[0].id);
  assert.equal(list.children[0].getAttribute("aria-selected"), "true");
  key("ArrowUp");
  assert.equal(input.getAttribute("aria-activedescendant"), list.children[1].id);
  assert.equal(document.activeElement, input);
  key("Escape");
  assert.equal(list.hidden, true);
  assert.equal(input.getAttribute("aria-expanded"), "false");
  assert.equal(input.hasAttribute("aria-activedescendant"), false);
  assert.equal(input.value, "foot");
  key("ArrowDown");
  key("Enter");
  assert.deepEqual(navigations, ["https://service.test/footer"]);
  key("ArrowDown");
  const title = list.children[1].firstElementChild;
  assert.equal(title.dispatchEvent(new dom.window.MouseEvent("pointerdown",
    { bubbles: true, cancelable: true })), false);
  title.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }));
  assert.deepEqual(navigations, ["https://service.test/footer", "https://service.test/header"]);
  key("ArrowDown");
  assert.equal(key("Tab"), true);
  form.querySelector("button").focus();
  assert.equal(list.hidden, true);
});

await check(async ({ form, input, type, dom }) => {
  const pending = [];
  global.fetch = (url, options) => new Promise((resolve) => pending.push({ url, options, resolve }));
  initHeaderSearch();
  input.focus();
  type("foot");
  await wait();
  type("head");
  assert.equal(pending[0].options.signal.aborted, true);
  await wait();
  pending[1].resolve(response([pages[1]]));
  await wait(0);
  pending[0].resolve(response([pages[0]]));
  await wait(0);
  assert.equal(form.querySelector('[role="option"]').textContent, "DfE HeaderHeader guidance.");
  type("head");
  await wait();
  form.querySelector("button").focus();
  pending[2].resolve(response(pages));
  await wait(0);
  assert.equal(form.querySelector('[role="listbox"]').hidden, true);
  assert.equal(form.getAttribute("action"), "/search");
  form.dispatchEvent(new dom.window.Event("submit", { cancelable: true }));
});

await check(async ({ form, input, type, key, errors }) => {
  global.fetch = async () => ({ ok: false, status: 503 });
  initHeaderSearch();
  input.focus();
  type("head");
  await wait();
  assert.equal(form.querySelector('[role="listbox"]').hidden, true);
  assert.equal(form.querySelector('[role="status"]').classList.contains("govuk-visually-hidden"), false);
  assert.match(form.querySelector('[role="status"]').textContent, /unavailable.*still search/);
  assert.equal(errors.length, 1);
  assert.equal(key("Enter"), true);
  global.fetch = async () => response([{ title: "Unsafe", url: "https://other.test/page" }]);
  type("unsafe");
  await wait();
  assert.equal(errors.length, 2);
  assert.equal(form.querySelectorAll('[role="option"]').length, 0);
  global.fetch = async () => response([{ title: "<img src=x onerror=bad>", url: "/safe", description: "<script>bad</script>" }]);
  type("safe");
  await wait();
  assert.equal(form.querySelector('[role="option"]').textContent, "<img src=x onerror=bad><script>bad</script>");
  assert.equal(form.querySelectorAll("img, script").length, 0);
});

await check(async ({ dom, form, input, type, calls }) => {
  global.fetch = async (url) => { calls.push(url); return response([]); };
  initHeaderSearch();
  input.focus();
  type("h");
  await wait();
  assert.equal(calls.length, 0);
  type("x".repeat(101));
  await wait();
  assert.equal(calls.length, 0);
  assert.match(form.querySelector('[role="status"]').textContent, /100 characters/);
  type("x".repeat(100));
  await wait();
  assert.equal(calls.length, 1);
  assert.match(form.querySelector('[role="status"]').textContent, /No suggested pages/);
  input.dispatchEvent(new dom.window.Event("compositionstart"));
  type("head");
  await wait();
  assert.equal(calls.length, 1);
  input.dispatchEvent(new dom.window.Event("compositionend"));
  await wait();
  assert.equal(calls.length, 2);
  type("");
  assert.equal(form.querySelector('[role="listbox"]').hidden, true);
});

await check(async ({ dom, form, input, type, errors }) => {
  const setTimeout = dom.window.setTimeout.bind(dom.window);
  dom.window.setTimeout = (callback, delay) => setTimeout(callback, delay === 5000 ? 20 : delay);
  global.fetch = (_, { signal }) => new Promise((_, reject) => {
    signal.addEventListener("abort", () => reject(new Error("Aborted")));
  });
  initHeaderSearch();
  input.focus();
  type("head");
  await wait();
  assert.equal(errors.length, 1);
  assert.match(errors[0].message, /timed out/);
  assert.match(form.querySelector('[role="status"]').textContent, /unavailable/);
});

await check(async ({ form, input, calls }) => {
  form.removeAttribute("data-dfe-search-suggestions");
  initHeaderSearch();
  assert.equal(input.hasAttribute("role"), false);
  assert.equal(calls.length, 0);
  form.dataset.dfeSearchSuggestions = "https://other.test/search";
  assert.throws(() => initHeaderSearch(), /same-origin/);
  assert.equal(input.hasAttribute("role"), false);
});

console.log("Header search autocomplete tests passed.");
