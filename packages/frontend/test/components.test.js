import { strict as assert } from "node:assert";
import { JSDOM } from "jsdom";
import {
  initAutocomplete,
  initComponents,
  initDataTables,
  initDialogs,
  initHeaders,
  initInterventions,
  initOptionSelects,
  initPrintButtons,
  initSubNavigation,
  initReorderableLists,
  initTables
} from "../dist/index.js";

function setup(markup) {
  const dom = new JSDOM(markup, { url: "https://service.test/" });
  global.window = dom.window;
  global.document = dom.window.document;
  global.Element = dom.window.Element;
  global.Node = dom.window.Node;
  global.HTMLElement = dom.window.HTMLElement;
  global.HTMLDialogElement = dom.window.HTMLDialogElement;
  global.HTMLTableCellElement = dom.window.HTMLTableCellElement;
  global.Event = dom.window.Event;
  return dom;
}

function key(dom, element, value) {
  return element.dispatchEvent(new dom.window.KeyboardEvent("keydown", {
    key: value,
    bubbles: true,
    cancelable: true
  }));
}

function rowsIn(table) {
  return Array.from(table.tBodies[0].rows).map((row) => row.dataset.id);
}

{
  const dom = setup(`
    <a href="#page-top" data-dfe-back-to-top>Back to top</a>
    <main id="page-top"><h1>Top</h1></main>
    <details data-dfe-context-menu><summary>Actions</summary><ul><li><a href="/edit">Edit</a></li></ul></details>
  `);
  const target = document.querySelector("#page-top");
  const link = document.querySelector("[data-dfe-back-to-top]");
  const menu = document.querySelector("[data-dfe-context-menu]");
  initComponents();
  initComponents();
  assert.equal(document.querySelectorAll("details[data-dfe-context-menu]").length, 1);
  menu.open = true;
  key(dom, menu, "Escape");
  assert.equal(menu.open, false);
  assert.equal(document.activeElement, menu.querySelector("summary"));
  menu.open = true;
  document.body.dispatchEvent(new dom.window.Event("pointerdown", { bubbles: true }));
  assert.equal(menu.open, false);
  link.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true, cancelable: true }));
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(document.activeElement, target);
  assert.equal(target.getAttribute("tabindex"), "-1");
  dom.window.close();
}

{
  const dom = setup(`
    <div data-dfe-context-menu>
      <button type="button" disabled>Actions</button>
      <ul><li><a href="/edit">Edit</a></li><li><button disabled>Unavailable</button></li>
        <li hidden><a href="/hidden">Hidden</a></li>
        <li><button type="button">Copy</button></li><li><input aria-label="Search actions"></li></ul>
    </div><button id="outside">Outside</button>
  `);
  const root = document.querySelector("[data-dfe-context-menu]");
  const trigger = root.querySelector(":scope > button");
  const list = root.querySelector("ul");
  const actions = list.querySelectorAll("a, button");
  initComponents();
  initComponents();
  assert.equal(trigger.disabled, false);
  assert.equal(list.hidden, true);
  assert.equal(trigger.getAttribute("aria-controls"), list.id);
  trigger.focus();
  key(dom, trigger, "ArrowDown");
  assert.equal(list.hidden, false);
  assert.equal(trigger.getAttribute("aria-expanded"), "true");
  assert.equal(document.activeElement, actions[0]);
  key(dom, actions[0], "ArrowDown");
  assert.equal(document.activeElement, actions[3]);
  key(dom, actions[3], "ArrowDown");
  assert.equal(document.activeElement, actions[0]);
  key(dom, actions[0], "End");
  assert.equal(document.activeElement, actions[3]);
  key(dom, actions[3], "Home");
  assert.equal(document.activeElement, actions[0]);
  const input = list.querySelector("input");
  input.focus();
  assert.equal(key(dom, input, "ArrowDown"), true);
  assert.equal(document.activeElement, input);
  key(dom, input, "Escape");
  assert.equal(list.hidden, true);
  assert.equal(document.activeElement, trigger);
  trigger.click();
  assert.equal(list.hidden, false);
  document.querySelector("#outside").focus();
  assert.equal(list.hidden, true);
  trigger.click();
  actions[3].focus();
  actions[3].click();
  assert.equal(list.hidden, true);
  assert.equal(document.activeElement, trigger);
  trigger.click();
  document.body.dispatchEvent(new dom.window.Event("pointerdown", { bubbles: true }));
  assert.equal(list.hidden, true);
  dom.window.close();
}

{
  const dom = setup('<a href="#page-top" class="dfe-back-to-top--fixed" data-dfe-back-to-top>Back to top</a>');
  const target = document.body;
  target.id = "page-top";
  target.style.overflowY = "auto";
  let top = 0;
  target.getBoundingClientRect = () => ({ top });
  const link = document.querySelector("a");
  initComponents();
  initComponents();
  assert.equal(link.hidden, true);
  top = -239;
  document.dispatchEvent(new dom.window.Event("scroll"));
  assert.equal(link.hidden, true);
  top = -240;
  document.dispatchEvent(new dom.window.Event("scroll"));
  assert.equal(link.hidden, false);
  link.focus();
  top = 0;
  document.dispatchEvent(new dom.window.Event("scroll"));
  assert.equal(link.hidden, false);
  link.click();
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(document.activeElement, target);
  assert.equal(link.hidden, true);
  dom.window.close();
}

{
  const dom = setup('<div id="pane" style="overflow-y: auto"><h1 id="page-top">Top</h1><a href="#page-top" class="dfe-back-to-top--fixed" data-dfe-back-to-top>Back to top</a></div>');
  const pane = document.querySelector("#pane");
  const target = document.querySelector("h1");
  const link = document.querySelector("a");
  pane.getBoundingClientRect = () => ({ top: 100 });
  Object.defineProperties(pane, { clientHeight: { value: 500 }, scrollHeight: { value: 1000 } });
  let top = 100;
  target.getBoundingClientRect = () => ({ top });
  initComponents();
  top = -139;
  pane.dispatchEvent(new dom.window.Event("scroll"));
  assert.equal(link.hidden, true);
  top = -140;
  pane.dispatchEvent(new dom.window.Event("scroll"));
  assert.equal(link.hidden, false);
  pane.style.overflowY = "visible";
  window.dispatchEvent(new dom.window.Event("resize"));
  assert.equal(link.hidden, true);
  dom.window.close();
}

for (const fixed of [false, true]) {
  const dom = setup(`<main id="page-top" style="overflow-y: auto"><a href="#page-top" class="${fixed ? "dfe-back-to-top--fixed" : ""}" data-dfe-back-to-top>Back to top</a></main>`);
  const target = document.querySelector("main");
  const link = document.querySelector("a");
  target.scrollTop = 240;
  initComponents();
  assert.equal(link.hidden, false);
  link.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true, cancelable: true, ctrlKey: true }));
  assert.equal(target.scrollTop, 240);
  link.click();
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(target.scrollTop, 0);
  assert.equal(document.activeElement, target);
  dom.window.close();
}

{
  const dom = setup(`
    <form id="form">
      <label for="person">Choose a person</label>
      <select id="person" name="person" required data-dfe-autocomplete>
        <option value="">Choose a person</option>
        <option value="user-1">Ada Example</option>
        <option value="user-2" selected>Grace Example</option>
      </select>
      <button type="reset">Reset</button>
    </form>
  `);
  const select = document.querySelector("select");
  const form = document.querySelector("form");
  initAutocomplete();
  initAutocomplete();
  const input = document.querySelector("#person");
  const list = document.querySelector('[role="listbox"]');
  assert.equal(input.value, "Grace Example");
  assert.equal(select.id, "person-select");
  assert.equal(select.required, false);
  assert.equal(input.required, true);
  input.value = "Grace";
  input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
  key(dom, input, "Escape");
  assert.equal(input.value, "Grace Example");
  assert.equal(select.value, "user-2");
  input.value = "Ada";
  input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
  assert.equal(list.hidden, false);
  assert.equal(key(dom, input, "ArrowDown"), false);
  assert.equal(key(dom, input, "Enter"), false);
  assert.equal(select.value, "user-1");
  assert.equal(new dom.window.FormData(form).get("person"), "user-1");
  assert.match(document.querySelector('[role="status"]').textContent, /selected/);

  input.value = "not a person";
  input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
  assert.equal(select.value, "");
  assert.equal(input.checkValidity(), false);
  assert.equal(new dom.window.FormData(form).get("person"), "");
  key(dom, input, "Escape");
  assert.equal(input.value, "not a person");
  assert.equal(select.value, "");

  input.value = "Ada";
  input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
  const pointerOption = list.querySelector('[role="option"]');
  pointerOption.dispatchEvent(new dom.window.MouseEvent("pointerdown", { bubbles: true, cancelable: true }));
  pointerOption.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }));
  assert.equal(select.value, "user-1");
  assert.equal(document.activeElement, input);
  assert.equal(new dom.window.FormData(form).get("person"), "user-1");

  form.reset();
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(select.value, "user-2");
  assert.equal(input.value, "Grace Example");
  dom.window.close();
}

{
  const dom = setup(`
    <details id="categories" data-dfe-option-select data-dfe-searchable="true" open>
      <summary>Categories</summary>
      <fieldset><legend class="govuk-visually-hidden">Categories</legend>
        <div class="govuk-checkboxes__item"><input id="one" type="checkbox" value="one" checked><label for="one">Primary</label></div>
        <div class="govuk-checkboxes__item"><input id="two" type="checkbox" value="two"><label for="two">Secondary</label></div>
      </fieldset>
    </details>
  `);
  initOptionSelects();
  initOptionSelects();
  const search = document.querySelector(".dfe-option-select__search");
  const checkboxes = document.querySelectorAll('input[type="checkbox"]');
  search.value = "secondary";
  search.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
  assert.equal(checkboxes[0].closest(".govuk-checkboxes__item").hidden, true);
  assert.equal(checkboxes[0].checked, true);
  assert.equal(checkboxes[1].closest(".govuk-checkboxes__item").hidden, false);
  assert.match(document.querySelector(".dfe-option-select__status").textContent, /1 selected/);
  search.value = "nothing";
  search.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
  assert.match(document.querySelector(".dfe-option-select__status").textContent, /No matching options/);
  assert.equal(checkboxes[0].checked, true);
  dom.window.close();
}

{
  const dom = setup(`
    <div data-dfe-table data-dfe-searchable="true" data-dfe-sortable="true">
      <table><caption>People</caption>
        <thead><tr><th scope="col">Name</th><th scope="col" data-dfe-sort="number">Score</th></tr></thead>
        <tbody>
          <tr data-id="first"><td>Ada</td><td data-sort-value="2">Two</td></tr>
          <tr data-id="second"><td>Grace</td><td data-sort-value="2">Two</td></tr>
          <tr data-id="third"><td>Linus</td><td data-sort-value="10">Ten</td></tr>
        </tbody>
      </table>
    </div>
    <div data-dfe-table data-dfe-sortable="true">
      <table><caption>Invalid values</caption><thead><tr><th data-dfe-sort="number">Amount</th></tr></thead>
        <tbody><tr data-id="bad"><td>not numeric</td></tr><tr data-id="valid"><td>1</td></tr></tbody>
      </table>
    </div>
  `);
  const wrappers = document.querySelectorAll("[data-dfe-table]");
  const table = wrappers[0].querySelector("table");
  initTables();
  initTables();
  const search = wrappers[0].querySelector(".dfe-table__search");
  search.value = "grace";
  search.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
  assert.deepEqual(rowsIn(table), ["first", "second", "third"]);
  assert.equal(table.tBodies[0].rows[0].hidden, true);
  assert.equal(table.tBodies[0].rows[1].hidden, false);
  search.value = "";
  search.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
  const sortButton = wrappers[0].querySelector(".dfe-table__sort");
  sortButton.click();
  assert.deepEqual(rowsIn(table), ["first", "second", "third"]);
  assert.equal(wrappers[0].querySelector('[data-dfe-sort="number"]').getAttribute("aria-sort"), "ascending");
  sortButton.click();
  assert.deepEqual(rowsIn(table), ["third", "first", "second"]);
  const errors = [];
  const originalError = console.error;
  console.error = (_, error) => errors.push(error);
  wrappers[1].querySelector(".dfe-table__sort").click();
  console.error = originalError;
  assert.equal(errors.length, 1);
  assert.match(wrappers[1].querySelector(".dfe-table__status").textContent, /invalid number sort value/);

  const dataTablesDom = setup(`
    <div data-dfe-table data-dfe-datatable data-dfe-searchable="false" data-dfe-sortable="true">
      <table><caption>Existing entries</caption><thead><tr><th>Name</th></tr></thead><tbody><tr><td>One</td></tr></tbody></table>
    </div>
  `);
  const wrapper = document.querySelector("[data-dfe-table]");
  initTables();
  assert.equal(wrapper.querySelector(".dfe-table__search"), null);
  const calls = [];
  class Adapter {
    constructor(datatable, options) {
      calls.push({ datatable, options });
    }
  }
  initDataTables(Adapter);
  initDataTables(Adapter);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].options.searching, false);
  assert.equal(calls[0].options.ordering, true);
  assert.equal(calls[0].options.paging, true);
  assert.equal(calls[0].options.autoWidth, false);
  assert.match(calls[0].options.language.search, /Existing entries/);
  dataTablesDom.window.close();
  dom.window.close();
}

{
  const dom = setup(`
    <form id="task-form">
      <ol aria-label="Tasks" data-dfe-reorderable data-dfe-order-name="order">
        <li data-dfe-reorder-item data-dfe-value="a"><span data-dfe-reorder-label>First task</span></li>
        <li data-dfe-reorder-item data-dfe-value="b"><span data-dfe-reorder-label>Second task</span></li>
        <li data-dfe-reorder-item data-dfe-value="c"><span data-dfe-reorder-label>Third task</span></li>
      </ol>
    </form>
  `);
  const list = document.querySelector("ol");
  initReorderableLists();
  initReorderableLists();
  const orderedValues = () => Array.from(list.querySelectorAll("[data-dfe-reorder-input]"), (input) => input.value);
  assert.deepEqual(orderedValues(), ["a", "b", "c"]);
  const third = list.querySelector('[data-dfe-value="c"]');
  const moveUp = third.querySelector('[aria-label="Move up: Third task"]');
  moveUp.click();
  assert.deepEqual(Array.from(list.querySelectorAll("[data-dfe-reorder-item]"), (item) => item.dataset.dfeValue), ["a", "c", "b"]);
  assert.deepEqual(orderedValues(), ["a", "c", "b"]);
  assert.equal(document.activeElement, moveUp);
  assert.match(document.querySelector(".dfe-reorderable-list__status").textContent, /Position 2 of 3/);
  const firstUp = list.querySelector('[data-dfe-value="a"] [aria-label="Move up: First task"]');
  firstUp.focus();
  firstUp.click();
  assert.equal(document.activeElement, firstUp);
  assert.match(document.querySelector(".dfe-reorderable-list__status").textContent, /already first/);

  const handle = third.querySelector(".dfe-reorderable-list__handle");
  const dataTransfer = { effectAllowed: "", dropEffect: "", setData() {} };
  const start = new dom.window.Event("dragstart", { bubbles: true, cancelable: true });
  Object.defineProperty(start, "dataTransfer", { value: dataTransfer });
  handle.dispatchEvent(start);
  assert.equal(third.dataset.dfeDragging, "true");
  const drop = new dom.window.Event("drop", { bubbles: true, cancelable: true });
  Object.defineProperty(drop, "dataTransfer", { value: dataTransfer });
  list.querySelector('[data-dfe-value="a"]').dispatchEvent(drop);
  assert.deepEqual(Array.from(list.querySelectorAll("[data-dfe-reorder-item]"), (item) => item.dataset.dfeValue), ["c", "a", "b"]);
  assert.deepEqual(orderedValues(), ["c", "a", "b"]);
  assert.equal(document.activeElement, handle);
  assert.equal(third.hasAttribute("data-dfe-dragging"), false);
  assert.deepEqual(Array.from(new dom.window.FormData(document.querySelector("form")).getAll("order")), ["c", "a", "b"]);
  dom.window.close();
}

{
  const dom = setup(`
    <button type="button" data-dfe-dialog-open="example-modal" disabled>Open example modal</button>
    <dialog open class="dfe-modal" id="example-modal" data-dfe-dialog aria-labelledby="example-modal-title">
      <h2 id="example-modal-title">Title</h2>
      <button type="button" data-dfe-dialog-close disabled>Close</button>
    </dialog>
  `);
  const dialog = document.querySelector("dialog");
  dialog.showModal = function () { this.open = true; };
  let closeCalls = 0;
  dialog.close = function () {
    if (!this.open) return;
    closeCalls += 1;
    this.open = false;
    this.dispatchEvent(new dom.window.Event("close"));
  };
  const trigger = document.querySelector("[data-dfe-dialog-open]");
  initDialogs();
  assert.equal(dialog.querySelector("[data-dfe-dialog-close]").disabled, false);
  assert.equal(dialog.open, false);
  assert.equal(trigger.disabled, false);
  closeCalls = 0;
  trigger.focus();
  trigger.click();
  assert.equal(dialog.open, true);

  let cancelEvents = 0;
  dialog.addEventListener("cancel", () => { cancelEvents += 1; });
  const preventEscape = (event) => event.preventDefault();
  const title = dialog.querySelector("h2");
  title.addEventListener("keydown", preventEscape);
  const preventedEscape = new dom.window.KeyboardEvent("keydown", {
    key: "Escape",
    bubbles: true,
    cancelable: true
  });
  title.dispatchEvent(preventedEscape);
  assert.equal(preventedEscape.defaultPrevented, true);
  assert.equal(cancelEvents, 0);
  assert.equal(dialog.open, true);
  title.removeEventListener("keydown", preventEscape);

  let vetoCalls = 0;
  const veto = (event) => {
    vetoCalls += 1;
    event.preventDefault();
  };
  dialog.addEventListener("cancel", veto);
  const vetoedEscape = new dom.window.KeyboardEvent("keydown", {
    key: "Escape",
    bubbles: true,
    cancelable: true
  });
  dialog.dispatchEvent(vetoedEscape);
  assert.equal(vetoedEscape.defaultPrevented, true);
  assert.equal(cancelEvents, 1);
  assert.equal(vetoCalls, 1);
  assert.equal(dialog.open, true);
  assert.equal(closeCalls, 0);
  dialog.removeEventListener("cancel", veto);

  const escape = new dom.window.KeyboardEvent("keydown", {
    key: "Escape",
    bubbles: true,
    cancelable: true
  });
  dialog.dispatchEvent(escape);
  assert.equal(escape.defaultPrevented, true);
  assert.equal(cancelEvents, 2);
  assert.equal(vetoCalls, 1);
  assert.equal(dialog.open, false);
  assert.equal(closeCalls, 1);
  assert.equal(document.activeElement, trigger);
  dialog.dispatchEvent(new dom.window.KeyboardEvent("keydown", {
    key: "Escape",
    bubbles: true,
    cancelable: true
  }));
  assert.equal(cancelEvents, 2);
  assert.equal(closeCalls, 1);

  trigger.click();
  dialog.querySelector("[data-dfe-dialog-close]").click();
  assert.equal(dialog.open, false);
  assert.equal(closeCalls, 2);
  assert.equal(document.activeElement, trigger);

  let requestCloseCalls = 0;
  dialog.requestClose = function () {
    requestCloseCalls += 1;
    const cancel = new dom.window.Event("cancel", { cancelable: true });
    if (this.dispatchEvent(cancel)) this.close();
  };
  trigger.click();
  dialog.dispatchEvent(new dom.window.KeyboardEvent("keydown", {
    key: "Escape",
    bubbles: true,
    cancelable: true
  }));
  assert.equal(requestCloseCalls, 1);
  assert.equal(cancelEvents, 3);
  assert.equal(closeCalls, 3);
  dialog.dispatchEvent(new dom.window.KeyboardEvent("keydown", {
    key: "Escape",
    bubbles: true,
    cancelable: true
  }));
  assert.equal(requestCloseCalls, 1);
  assert.equal(document.activeElement, trigger);
  dom.window.close();
}

{
  const dom = setup(`
    <aside data-dfe-intervention>
      <p>Suggestion</p><button type="button" data-dfe-intervention-dismiss disabled>Hide suggestion</button>
    </aside>
    <h2 id="usage">Usage</h2>
    <button type="button" data-dfe-print disabled class="govuk-link dfe-print">Print this page</button>
  `);
  let printCalls = 0;
  dom.window.print = () => { printCalls += 1; };
  initInterventions();
  initPrintButtons();
  initInterventions();
  initPrintButtons();
  const dismiss = document.querySelector("[data-dfe-intervention-dismiss]");
  const panel = document.querySelector("[data-dfe-intervention]");
  const heading = document.querySelector("#usage");
  assert.equal(dismiss.disabled, false);
  dismiss.click();
  assert.equal(panel.hidden, true);
  assert.equal(document.activeElement, heading);
  assert.equal(heading.getAttribute("tabindex"), "-1");
  const print = document.querySelector("[data-dfe-print]");
  assert.equal(print.disabled, false);
  print.click();
  assert.equal(printCalls, 1);
  dom.window.close();
}

{
  const dom = setup(`
    <nav data-dfe-sub-navigation aria-label="Pages">
      <ul style="padding:0px;column-gap:4px">
        <li><a href="/one" aria-current="page">One</a></li>
        <li><a href="/two">Two</a></li>
        <li><a href="/three">Three</a></li>
        <li><a href="/four">Four</a></li>
      </ul>
    </nav>
  `);
  global.getComputedStyle = dom.window.getComputedStyle.bind(dom.window);
  global.ResizeObserver = class { observe() {} };
  global.requestAnimationFrame = (callback) => { callback(0); return 1; };
  const navigation = document.querySelector("nav");
  const list = navigation.querySelector("ul");
  const links = [...list.querySelectorAll("a")];
  let width = 280;
  Object.defineProperty(list, "clientWidth", { get: () => width });
  dom.window.HTMLElement.prototype.getBoundingClientRect = function () {
    return { width: this.classList.contains("dfe-page-navigation__overflow") ? 60 : 100 };
  };
  initSubNavigation();
  initSubNavigation();
  const overflow = navigation.querySelector(".dfe-page-navigation__overflow");
  const details = overflow.querySelector("details");
  const summary = details.querySelector("summary");
  const menu = details.querySelector("ul");
  assert.equal(navigation.querySelectorAll("details").length, 1);
  assert.equal(overflow.hidden, false);
  assert.deepEqual([...list.querySelectorAll(":scope > li > a")].map(a => a.textContent), ["One", "Two"]);
  assert.deepEqual([...menu.querySelectorAll("a")], links.slice(2));
  assert.equal(summary.textContent, "More");
  assert.equal(links[0].getAttribute("aria-current"), "page");
  details.open = true;
  links[2].focus();
  assert.equal(key(dom, links[2], "Escape"), false);
  assert.equal(details.open, false);
  assert.equal(document.activeElement, summary);
  details.open = true;
  document.body.dispatchEvent(new dom.window.Event("pointerdown", { bubbles: true }));
  assert.equal(details.open, false);
  details.open = true;
  links[2].focus();
  width = 1000;
  dom.window.dispatchEvent(new dom.window.Event("resize"));
  assert.equal(overflow.hidden, true);
  assert.deepEqual([...list.querySelectorAll(":scope > li > a")], links);
  assert.equal(document.activeElement, links[2]);
  width = 280;
  dom.window.dispatchEvent(new dom.window.Event("resize"));
  assert.equal(details.open, true);
  assert.equal(document.activeElement, links[2]);
  assert.equal(menu.contains(links[2]), true);
  document.body.insertAdjacentHTML("beforeend", `
    <div>
      <nav data-dfe-page-navigation aria-label="On this page">
        <ul style="padding:0px;column-gap:4px">
          <li><a href="#section-one">Section one</a></li>
          <li><a href="#section-two">Section two</a></li>
        </ul>
      </nav>
      <h2 id="section-one">Section one</h2><h2 id="section-two">Section two</h2>
    </div>
  `);
  const pageNavigation = document.querySelector("[data-dfe-page-navigation]");
  Object.defineProperty(pageNavigation.querySelector("ul"), "clientWidth", { get: () => 150 });
  pageNavigation.getBoundingClientRect = () => ({ bottom: 40, height: 40 });
  document.querySelector("#section-one").getBoundingClientRect = () => ({ top: 100 });
  document.querySelector("#section-two").getBoundingClientRect = () => ({ top: 400 });
  initComponents();
  const pageLink = pageNavigation.querySelector('a[href="#section-one"]');
  assert.equal(pageLink.getAttribute("aria-current"), "location");
  assert.equal(pageNavigation.querySelector(".dfe-page-navigation__overflow").hidden, false);
  pageLink.addEventListener("click", (event) => event.preventDefault());
  pageLink.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true, cancelable: true }));
  assert.equal(document.activeElement, document.querySelector("#section-one"));
  assert.equal(document.activeElement.getAttribute("tabindex"), "-1");
  assert.equal(links[0].getAttribute("aria-current"), "page");
  dom.window.close();
}

{
  const dom = setup(`
    <header>
      <details data-dfe-header-disclosure><summary>Search</summary><input type="search"></details>
      <details data-dfe-header-disclosure><summary>Menu</summary><nav><a href="/guide">Guide</a></nav></details>
    </header>
  `);
  const [search, menu] = document.querySelectorAll("details");
  initHeaders();
  initHeaders();
  assert.equal(document.querySelectorAll("details").length, 2);
  search.querySelector("summary").click();
  menu.querySelector("summary").click();
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(search.open, false);
  assert.equal(menu.open, true);
  menu.open = false;
  search.open = true;
  menu.open = true;
  menu.dispatchEvent(new dom.window.Event("toggle"));
  assert.equal(search.open, false);
  menu.querySelector("a").focus();
  assert.equal(key(dom, menu.querySelector("a"), "Escape"), false);
  assert.equal(menu.open, false);
  assert.equal(document.activeElement, menu.querySelector("summary"));
  search.open = true;
  const input = search.querySelector("input");
  input.addEventListener("keydown", event => event.preventDefault(), { once: true });
  key(dom, input, "Escape");
  assert.equal(search.open, true);
  key(dom, input, "Escape");
  assert.equal(search.open, false);
  assert.equal(document.activeElement, search.querySelector("summary"));
  menu.open = true;
  document.body.dispatchEvent(new dom.window.Event("pointerdown", { bubbles: true }));
  assert.equal(menu.open, false);
  dom.window.close();
}

console.log("DfE component interaction tests passed.");
