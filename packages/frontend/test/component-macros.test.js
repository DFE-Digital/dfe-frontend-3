import assert from "node:assert";
import nunjucks from "nunjucks";
import { configureNunjucks } from "dfe-frontend3/nunjucks";

const environment = configureNunjucks(new nunjucks.Environment(
  new nunjucks.FileSystemLoader(["nunjucks", "node_modules/govuk-frontend/dist"]),
  { autoescape: true }
));

function render(component, name, params, body) {
  const template = body === undefined
    ? `{% from "components/${component}/macro.njk" import ${name} %}{{ ${name}(params) }}`
    : `{% from "components/${component}/macro.njk" import ${name} %}{% call ${name}(params) %}${body}{% endcall %}`;
  return environment.renderString(template, { params });
}

const attack = '"><script>alert(1)</script>';
const escaped = /&quot;&gt;&lt;script&gt;/;

// Every component: [slug, macro, valid params, body]
const cases = [
  ["back-to-top", "dfeBackToTop", {}, undefined, /href="#main-content" data-dfe-back-to-top>Back to top<\/a>/],
  ["badge", "dfeBadge", { text: "New", variant: "green" }, undefined, /<span class="dfe-badge dfe-badge--green">New<\/span>/],
  ["card", "dfeCard", { title: "Card", href: "/card" }, "<p>Body</p>", /<h3 class="dfe-card__title"><a class="govuk-link" href="\/card">Card<\/a><\/h3>\s*<p>Body<\/p>/],
  ["card-grid", "dfeCardGrid", {}, '<article class="dfe-card">First</article><article class="dfe-card">Second</article>', /<div class="dfe-card-grid"><article class="dfe-card">First<\/article><article class="dfe-card">Second<\/article><\/div>/],
  ["chips", "dfeChip", { text: "Security", selected: true, removeHref: "/standards?category=data" }, undefined, /class="dfe-chip dfe-chip--selected dfe-chip--removable"[\s\S]*aria-label="Remove Security"/],
  ["chip-group", "dfeChipGroup", { label: "Selected filters" }, "<li>First</li><li>Second</li>", /<ul class="dfe-chip-group" role="list" aria-label="Selected filters"><li>First<\/li><li>Second<\/li><\/ul>/],
  ["download", "dfeDownload", { href: "/a.pdf", text: "Guide", fileType: "PDF", fileSize: "2 MB" }, undefined, /class="govuk-link dfe-download__link" href="\/a.pdf">Guide<\/a><span class="dfe-download__meta"> \(PDF, 2 MB\)/],
  ["downloads", "dfeDownloads", {}, "<li>One</li>", /<h2 class="govuk-heading-m">Documents<\/h2>\s*<ul class="govuk-list"><li>One<\/li><\/ul>/],
  ["hero", "dfeHero", { title: "Hero", description: "Intro" }, "<p>Extra</p>", /<h2 class="dfe-hero__title">Hero<\/h2>\s*<p class="dfe-hero__description">Intro<\/p>\s*<p>Extra<\/p>/],
  ["context-menu", "dfeContextMenu", {}, "<li><a href=\"/a\">A</a></li>", /<div class="dfe-context-menu" data-dfe-context-menu>[\s\S]*type="button"[^>]*disabled>Actions<\/button>[\s\S]*role="list" aria-label="Actions"/],
  ["side-navigation", "dfeSideNavigation", { label: "Section" }, "<li>x</li>", /<nav class="dfe-side-navigation" aria-label="Section">/],
  ["modal", "dfeModal", { id: "m1", title: "Confirm" }, "<p>Sure?</p>", /<dialog open class="dfe-dialog dfe-modal dfe-modal--middle dfe-modal--medium" id="m1" data-dfe-dialog aria-labelledby="m1-title">[\s\S]*aria-label="Close modal"[\s\S]*<div class="dfe-dialog__body"><p>Sure\?<\/p><\/div>[\s\S]*dfe-modal__footer/],
  ["context-blade", "dfeContextBlade", { id: "b1", title: "Details" }, "<p>x</p>", /class="dfe-dialog dfe-context-blade"/],
  ["stat-card", "dfeStatCard", { title: "Users", value: "12", description: "Active" }, undefined, /<h3 class="dfe-stat-card__title">Users<\/h3>\s*<p class="dfe-stat-card__value">12<\/p>\s*<p class="dfe-stat-card__description">Active<\/p>/],
  ["sub-navigation", "dfeSubNavigation", { label: "Pages" }, "<li>x</li>", /<nav class="dfe-sub-navigation dfe-page-navigation dfe-page-navigation--static" data-dfe-sub-navigation aria-label="Pages">/],
  ["filter", "dfeFilter", { id: "f1", label: "Filter", action: "/search" }, "<fieldset></fieldset>", /<section id="f1" class="dfe-filter" aria-labelledby="f1-heading">[\s\S]*<h2 class="dfe-filter__title" id="f1-heading">Filter<\/h2>[\s\S]*<form class="dfe-filter__content" method="get" action="\/search">[\s\S]*<fieldset><\/fieldset>[\s\S]*<div class="dfe-filter__actions">[\s\S]*type="submit">Apply filters<\/button>/],
  ["table", "dfeTable", { id: "t1", caption: "People", sortable: true, dataTables: true }, "<tbody></tbody>", /<div id="t1" class="dfe-table" data-dfe-table data-dfe-searchable="false" data-dfe-sortable="true" data-dfe-datatable>\s*<table class="govuk-table">\s*<caption class="govuk-table__caption">People<\/caption>/],
  ["timeline", "dfeTimeline", { label: "History" }, "<li>x</li>", /<ol class="dfe-timeline" aria-label="History"><li>x<\/li><\/ol>/],
  ["stepper", "dfeStepper", { label: "Steps", horizontal: true }, "<li>x</li>", /class="dfe-stepper dfe-stepper--horizontal"[\s\S]*role="list" aria-label="Steps"/],
  ["step", "dfeStep", { title: "Design", status: "current", href: "#overview" }, "<p>Help</p>", /class="dfe-stepper__item dfe-stepper__item--current" aria-current="step"[\s\S]*href="#overview"[\s\S]*In progress/],
  ["progress", "dfeProgress", { id: "p1", label: "Done", value: 25, max: 50 }, undefined, /<progress class="dfe-progress__bar" id="p1" value="25" max="50">25 of 50<\/progress>/],
  ["toggle-switch", "dfeToggleSwitch", { id: "s1", name: "alerts", label: "Alerts", checked: true }, undefined, /<input class="dfe-toggle-switch__input" type="checkbox" role="switch" id="s1" name="alerts" checked>\s*<label class="dfe-toggle-switch__label" for="s1">Alerts<\/label>/],
  ["user-picker", "dfeUserPicker", { id: "u1", name: "user", label: "User", required: true }, '<option value="1">Ann</option>', /<select class="govuk-select" id="u1" name="user" data-dfe-autocomplete data-dfe-user-picker required>\s*<option value="">Choose a user<\/option>\s*<option value="1">Ann<\/option>/],
  ["autocomplete", "dfeAutocomplete", { id: "a1", name: "pick", label: "Pick" }, '<option value="1">One</option>', /data-dfe-autocomplete>\s*<option value="">Choose an option<\/option>/],
  ["intervention", "dfeIntervention", { title: "Try this", description: "Suggestion" }, '<button type="button" data-dfe-intervention-dismiss disabled>Hide suggestion</button>', /<aside class="dfe-intervention" data-dfe-intervention aria-label="Try this">[\s\S]*Hide suggestion/],
  ["option-select", "dfeOptionSelect", { id: "o1", label: "Topics" }, "<div>x</div>", /<details open id="o1" class="dfe-option-select" data-dfe-option-select data-dfe-searchable="true">\s*<summary>Topics<\/summary>\s*<fieldset>\s*<legend class="govuk-visually-hidden">Topics<\/legend>/],
  ["print", "dfePrint", {}, undefined, /<button type="button" class="govuk-link dfe-print" data-dfe-print disabled><span class="material-symbols-outlined" aria-hidden="true">print<\/span>Print this page<\/button>/],
  ["reorderable-list", "dfeReorderableList", { id: "r1", label: "Tasks" }, '<li data-dfe-reorder-item data-dfe-value="a">A</li>', /<ol id="r1" class="dfe-reorderable-list" aria-label="Tasks" data-dfe-reorderable data-dfe-order-name="order">/],
  ["toolbar", "dfeToolbar", { label: "Admin" }, "<a href=\"/x\">X</a>", /<div class="dfe-toolbar" role="group" aria-label="Admin"><a href="\/x">X<\/a><\/div>/]
];

for (const [slug, macro, params, body, expected] of cases) {
  assert.match(render(slug, macro, params, body), expected, `${macro} output`);
}
assert.strictEqual(cases.length, 29);
const modal = environment.renderString(`{% from "components/modal/macro.njk" import dfeModal %}
{% call(slot) dfeModal(params) %}{% if slot == 'footer' %}<button type="submit" form="edit-form">Save</button>{% else %}<form id="edit-form"></form>{% endif %}{% endcall %}`,
  { params: { id: "edit", title: attack, position: "bottom", size: "large", customFooter: true } });
assert.match(modal, /dfe-modal--bottom dfe-modal--large/);
assert.match(modal, escaped);
assert.match(modal, /dfe-dialog__body"><form id="edit-form"><\/form><\/div>[\s\S]*dfe-modal__footer">[\s\S]*form="edit-form">Save/);
assert.doesNotMatch(modal, /<script>|>Close<\/button>/);
for (const position of ["bottom", "top", "middle"]) {
  for (const size of ["small", "medium", "large"]) {
    assert.match(render("modal", "dfeModal", { id: "m", title: "Title", position, size }), new RegExp(`dfe-modal--${position} dfe-modal--${size}`));
  }
}
assert.throws(() => render("modal", "dfeModal", { id: "m", title: "Title", position: "left" }));
assert.throws(() => render("modal", "dfeModal", { id: "m", title: "Title", size: 123 }));
assert.throws(() => render("modal", "dfeModal", { id: "m", title: "Title", customFooter: "true" }));
assert.throws(() => render("modal", "dfeModal", { id: "m", title: "Title", customFooter: true }));
const filter = render("filter", "dfeFilter", { id: "filters", label: attack, action: "/standards", clearHref: "/standards?sort=date&view=list" },
  '<div class="dfe-filter__selected">Selected chips</div><details class="dfe-option-select"><summary>Categories</summary></details>');
assert.match(filter, escaped);
assert.doesNotMatch(filter, /<script>|<details open id="filters"/);
assert.match(filter, /href="\/standards\?sort=date&amp;view=list">Clear all/);
assert.ok(filter.indexOf("dfe-option-select") < filter.indexOf("dfe-filter__actions"));
assert.doesNotMatch(render("filter", "dfeFilter", { id: "f", label: "Filters", action: "/standards" }), /Clear all/);
const hero = render("hero", "dfeHero", { title: "Service introduction", eyebrow: attack, headingLevel: 1 },
  '<a class="govuk-link dfe-hero__action" href="/start">Get started</a>');
assert.match(hero, /dfe-hero__inner/);
assert.match(hero, /<p class="dfe-hero__eyebrow">/);
assert.match(hero, escaped);
assert.doesNotMatch(hero, /<script>/);
assert.ok(hero.indexOf("dfe-hero__eyebrow") < hero.indexOf("<h1"));
assert.match(hero, /Get started<\/a>\s*<\/div>\s*<\/header>/);
assert.doesNotMatch(render("hero", "dfeHero", { title: "Service", eyebrow: " " }), /dfe-hero__eyebrow/);
assert.throws(() => render("hero", "dfeHero", { title: "Service", eyebrow: 123 }));
const iconMenu = render("context-menu", "dfeContextMenu", { label: attack, icon: true }, "<li>Action</li>");
assert.match(iconMenu, /dfe-context-menu--icon/);
assert.match(iconMenu, /aria-hidden="true">more_vert/);
assert.match(iconMenu, /govuk-visually-hidden/);
assert.match(iconMenu, escaped);
assert.doesNotMatch(iconMenu, /<script>|role="menu"| hidden/);
assert.throws(() => render("context-menu", "dfeContextMenu", { label: "" }));
assert.throws(() => render("context-menu", "dfeContextMenu", { icon: "true" }));

// Escaping of every untrusted text parameter
for (const [slug, macro, params, body] of cases) {
  for (const key of ["title", "text", "label", "caption", "value", "description"]) {
    if (typeof params[key] === "string" || (slug === "stat-card" && key === "value")) {
      const html = render(slug, macro, { ...params, [key]: attack }, body);
      assert.match(html, escaped, `${macro}.${key} escaped`);
      assert.doesNotMatch(html, /<script>/, `${macro}.${key} not executable`);
    }
  }
}

// Invalid parameters fail explicitly
for (const params of [
  {}, { text: "x", href: "/a", removeHref: "/b" }, { text: "x", removeHref: "javascript:alert(1)" },
  { text: "x", href: "//example.test" }, { text: "x", selected: "true" },
  { text: "x", imageSrc: "/image.svg" }, { text: "x", imageSrc: "/image.svg", imageAlt: 123 },
  { text: "x", removeHref: "/standards", removeText: "" },
  { text: "x", size: "small" }, { text: "x", size: "medium" }, { text: "x", size: 123 }
]) {
  assert.throws(() => render("chips", "dfeChip", params));
}
assert.throws(() => render("chip-group", "dfeChipGroup", {}));
const removableChip = render("chips", "dfeChip", { text: attack, removeHref: "/standards?category=data&category=security", imageSrc: "/image.svg", imageAlt: "" }, '<svg aria-hidden="true"></svg>');
assert.match(removableChip, /aria-label="Remove &quot;&gt;&lt;script&gt;/);
assert.match(removableChip, /href="\/standards\?category=data&amp;category=security"/);
assert.match(removableChip, /class="dfe-chip__image"[^>]+alt=""/);
assert.match(removableChip, /<svg aria-hidden="true"><\/svg>/);
assert.doesNotMatch(removableChip, /<script>|role="button"|tabindex/);
assert.match(render("chips", "dfeChip", { text: "Browse", href: "/standards" }), /<a class="govuk-link dfe-chip" href="\/standards">/);
assert.match(render("chips", "dfeChip", { text: "Security", size: "large", selected: true, removeHref: "/standards" }),
  /class="dfe-chip dfe-chip--large dfe-chip--selected dfe-chip--removable"/);
assert.doesNotMatch(render("chips", "dfeChip", { text: "Security", size: "standard" }), /dfe-chip--large/);
assert.doesNotMatch(render("chips", "dfeChip", { text: "Static" }), /<a|selected|removable|tabindex/);
for (const variant of [undefined, "grey", "blue", "green", "amber", "yellow", "red"]) {
  const badge = render("badge", "dfeBadge", { text: attack, variant });
  assert.match(badge, new RegExp(`<span class="dfe-badge${variant ? ` dfe-badge--${variant}` : ""}">`));
  assert.match(badge, escaped);
  assert.doesNotMatch(badge, /govuk-tag|<strong|<script>|tabindex|role=/);
}
assert.throws(() => render("badge", "dfeBadge", { text: "x", variant: "purple" }));
assert.throws(() => render("badge", "dfeBadge", {}));
assert.throws(() => render("card", "dfeCard", { title: "x", headingLevel: 1 }));
assert.throws(() => render("card", "dfeCard", { title: "x", headingLevel: "3" }));
for (const params of [
  { title: "x", fullLink: true },
  { title: "x", fullLink: "true", href: "/card" },
  { title: "x", imageSrc: "/image.svg" },
  { title: "x", imageAlt: "" },
  { title: "x", imageSrc: "javascript:alert(1)", imageAlt: "" },
  { title: "x", imageSrc: "/image.svg", imageAlt: 123 },
  { title: "x", header: " " },
  { title: "x", footer: "" }
]) {
  assert.throws(() => render("card", "dfeCard", params));
}
const cardBody = '<p>Body</p><div class="dfe-card__actions"><button type="button">Action</button></div>';
const composedCard = render("card", "dfeCard", {
  title: attack, href: "/card", fullLink: true, headingLevel: 2,
  imageSrc: '/image.svg?x="', imageAlt: attack, header: attack, footer: attack
}, cardBody);
assert.match(composedCard, /<article class="dfe-card dfe-card--linked">/);
assert.match(composedCard, /<h2 class="dfe-card__title"><a class="govuk-link dfe-card__link" href="\/card">/);
assert.match(composedCard, /src="\/image.svg\?x=&quot;" alt="&quot;&gt;&lt;script&gt;/);
assert.ok(composedCard.indexOf("dfe-card__header") < composedCard.indexOf("dfe-card__image"));
assert.ok(composedCard.indexOf("dfe-card__image") < composedCard.indexOf("dfe-card__body"));
assert.ok(composedCard.indexOf("dfe-card__body") < composedCard.indexOf("dfe-card__footer"));
assert.ok(composedCard.includes(cardBody));
assert.doesNotMatch(composedCard, /<script>|tabindex|role=/);
assert.match(render("card", "dfeCard", { title: "x", imageSrc: "/image.svg", imageAlt: "" }), /alt=""/);
assert.doesNotMatch(render("card", "dfeCard", { title: "x", fullLink: false }), /dfe-card--linked|<a /);
assert.throws(() => render("hero", "dfeHero", { title: "x", headingLevel: 7 }));
assert.match(render("hero", "dfeHero", { title: "x", headingLevel: 1 }), /<h1 class="dfe-hero__title">/);
for (const href of ["javascript:alert(1)", "//example.test", "/\\x", "/a b", ""]) {
  assert.throws(() => render("card", "dfeCard", { title: "x", href }));
  assert.throws(() => render("download", "dfeDownload", { text: "x", href }));
  assert.throws(() => render("filter", "dfeFilter", { id: "f", label: "x", action: href }));
  assert.throws(() => render("filter", "dfeFilter", { id: "f", label: "x", action: "/s", clearHref: href }));
}
assert.throws(() => render("back-to-top", "dfeBackToTop", { target: "#a b" }));
assert.throws(() => render("back-to-top", "dfeBackToTop", { target: "javascript:alert(1)" }));
assert.throws(() => render("back-to-top", "dfeBackToTop", { fixed: "true" }));
const fixedBackToTop = render("back-to-top", "dfeBackToTop", { fixed: true, text: attack });
assert.match(fixedBackToTop, /class="govuk-link dfe-back-to-top dfe-back-to-top--fixed"/);
assert.match(fixedBackToTop, /<svg[^>]+aria-hidden="true" focusable="false"/);
assert.match(fixedBackToTop, escaped);
assert.doesNotMatch(fixedBackToTop, /<script>|data-dfe-back-to-top hidden/);
assert.doesNotMatch(render("back-to-top", "dfeBackToTop", { fixed: false }), /dfe-back-to-top--fixed|<svg/);
for (const id of ["", "1a", 'a" onclick="x', "a b"]) {
  assert.throws(() => render("modal", "dfeModal", { id, title: "x" }));
  assert.throws(() => render("table", "dfeTable", { id, caption: "x" }));
}
assert.throws(() => render("filter", "dfeFilter", { id: "f", label: "x", action: "/s", method: "post" }));
assert.throws(() => render("table", "dfeTable", { id: "t", caption: "x", sortable: "true" }));
assert.throws(() => render("toggle-switch", "dfeToggleSwitch", { id: "s", name: "n", label: "x", checked: "yes" }));
assert.throws(() => render("toggle-switch", "dfeToggleSwitch", { id: "s", name: 'n" x', label: "x" }));
assert.throws(() => render("user-picker", "dfeUserPicker", { id: "u", name: "u", label: "x", required: 1 }));
assert.throws(() => render("option-select", "dfeOptionSelect", { id: "o", label: "x", searchable: "no" }));
for (const [value, max] of [[-1, 10], [11, 10], [Number.NaN, 10], [1, 0], [1, Infinity], ["1", 10]]) {
  assert.throws(() => render("progress", "dfeProgress", { id: "p", label: "x", value, max }));
}
assert.match(render("progress", "dfeProgress", { id: "p", label: "x" }), /value="0" max="100">0 of 100/);
const step = render("step", "dfeStep", { title: attack, status: "error", statusText: attack, description: attack, href: "/design" });
assert.match(step, escaped);
assert.match(step, /dfe-stepper__item--error/);
assert.match(step, /aria-hidden="true"/);
assert.doesNotMatch(step, /<script>|aria-current|role="button"|tabindex/);
assert.match(render("step", "dfeStep", { title: "Build" }), /Not started/);
assert.doesNotMatch(render("step", "dfeStep", { title: "Build" }), /<a /);
for (const params of [{}, { title: "x", status: "active" }, { title: "x", statusText: "" },
  { title: "x", description: "" }, { title: "x", href: "//example.test" }, { title: "x", href: "javascript:alert(1)" }]) {
  assert.throws(() => render("step", "dfeStep", params));
}
assert.throws(() => render("stepper", "dfeStepper", { label: "" }));
assert.throws(() => render("stepper", "dfeStepper", { label: "Steps", horizontal: "true" }));
const progressVariants = render("progress", "dfeProgress", {
  id: "review", label: attack, value: 1, max: 8, colour: "green", size: "large", animated: true, showPercentage: true
});
assert.match(progressVariants, /class="dfe-progress dfe-progress--green dfe-progress--large dfe-progress--striped dfe-progress--animated"/);
assert.match(progressVariants, /value="1" max="8" aria-valuetext="13%"/);
assert.match(progressVariants, /class="dfe-progress__text">13%<\/span>/);
assert.match(progressVariants, /for="review"/);
assert.match(progressVariants, escaped);
assert.doesNotMatch(progressVariants, /<script>|style=|role=|tabindex/);
assert.match(render("progress", "dfeProgress", { id: "review", label: "Review", text: attack }), /aria-valuetext="&quot;&gt;&lt;script&gt;/);
const unknownProgress = render("progress", "dfeProgress", {
  id: "upload", label: "Document upload", colour: "yellow", size: "small", indeterminate: true
});
assert.match(unknownProgress, /class="dfe-progress dfe-progress--yellow dfe-progress--small"/);
assert.match(unknownProgress, /aria-valuetext="In progress"/);
assert.doesNotMatch(unknownProgress, / value=/);
for (const params of [
  { colour: "" }, { colour: "brown" }, { colour: attack }, { size: "tiny" }, { size: null },
  { text: "" }, { striped: "true" }, { animated: 1 }, { indeterminate: true, value: 1 },
  { indeterminate: true, showPercentage: true }
]) {
  assert.throws(() => render("progress", "dfeProgress", { id: "p", label: "x", ...params }));
}
assert.match(render("progress", "dfeProgress", {
  id: "p", label: "x", value: Number.MAX_VALUE, max: Number.MAX_VALUE, showPercentage: true
}), /aria-valuetext="100%"/);
assert.throws(() => render("reorderable-list", "dfeReorderableList", { id: "r", label: "x", orderName: "a b" }));
assert.throws(() => render("toolbar", "dfeToolbar", {}));
assert.throws(() => render("sub-navigation", "dfeSubNavigation", { label: "Pages", sticky: "true" }));
assert.match(render("sub-navigation", "dfeSubNavigation", { label: "Pages", sticky: true }, "<li>x</li>"),
  /class="dfe-sub-navigation dfe-page-navigation" data-dfe-sub-navigation/);

// Defaults and semantics
assert.match(render("filter", "dfeFilter", { id: "f", label: "x", action: "/s", method: "GET" }), /method="get"/);
assert.match(render("option-select", "dfeOptionSelect", { id: "o", label: "x", searchable: false }), /data-dfe-searchable="false"/);
assert.doesNotMatch(render("toggle-switch", "dfeToggleSwitch", { id: "s", name: "n", label: "x" }), / checked/);
assert.doesNotMatch(render("table", "dfeTable", { id: "t", caption: "x" }), /data-dfe-datatable|data-dfe-sortable="true"/);
assert.doesNotMatch(render("autocomplete", "dfeAutocomplete", { id: "a", name: "n", label: "x" }), / required|user-picker/);
assert.doesNotMatch(render("modal", "dfeModal", { id: "m", title: "x" }), /aria-modal|role=/);
assert.doesNotMatch(render("toolbar", "dfeToolbar", { label: "x" }), /role="toolbar"/);
assert.match(render("context-menu", "dfeContextMenu", { label: "More" }), /disabled>More<\/button>/);
assert.match(render("download", "dfeDownload", { href: "https://example.test/f", text: "x" }), /<\/a><\/div>/);
assert.match(render("card", "dfeCard", { title: "x", headingLevel: 4 }), /<h4 class="dfe-card__title">x<\/h4>/);

assert.match(render("intervention", "dfeIntervention", { title: "x", focusTarget: "usage" }), /data-dfe-intervention data-dfe-intervention-focus="usage" aria-label="x"/);
assert.doesNotMatch(render("intervention", "dfeIntervention", { title: "x" }), /intervention-focus/);
assert.throws(() => render("intervention", "dfeIntervention", { title: "x", focusTarget: 'a" b' }));
