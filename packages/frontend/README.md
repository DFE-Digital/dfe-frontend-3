# dfe-frontend3

The npm distribution of DfE Frontend 3. Import `dfe-frontend3/styles.css` and
use `setInterFont(true|false)` from the package entry point to select the
typography mode. The stylesheet expects its `assets/` directory to remain next
to the CSS file when hosted directly or from a CDN.

Load GOV.UK Frontend 6.6.0 CSS before the DfE stylesheet. The header uses the
upstream GOV.UK component with the DfE logo; its CSS is not bundled or
reimplemented by this package.

The brand token `--dfe-color-brand` aliases `--dfe-color-blue` (`#1d70b8`).
The compiled stylesheet and `design-tokens.json` include the complete GOV.UK
web palette, generated at build time through GOV.UK's Sass colour function.
Primary colours use `--dfe-color-<name>`; available variants use names such as
`--dfe-color-blue-tint-25` and `--dfe-color-blue-shade-50`. Other existing
semantic tokens remain unchanged. Sass is not a runtime dependency.

## Hero

The shared Hero matches DSL's homepage: a pale gradient, large dark heading,
optional eyebrow and description, restrained text widths and responsive spacing.
It works without JavaScript and respects the configured typeface.

```njk
{% from "dfe-frontend3/nunjucks/components/hero/macro.njk" import dfeHero %}
{% call dfeHero({ title: "Build accessible services", eyebrow: "For DfE digital teams",
  description: "Guidance for teams delivering education services.", headingLevel: 2 }) %}
  <a class="govuk-link dfe-hero__action" href="/design-system">Explore the design system</a>
{% endcall %}
```

Razor uses `<dfe-hero title="..." eyebrow="..." description="..." heading-level="2">`
with trusted child content. `title` is required; the other text is optional.
The heading level defaults to 2 and supports 1-6. Use level 1 only for the main
page heading. Actions remain native service-owned links/buttons, not hero options.

For authored HTML, wrap `p.dfe-hero__eyebrow`, `h2.dfe-hero__title`,
`p.dfe-hero__description` and any actions inside
`header.dfe-hero > div.dfe-hero__inner`. The inner wrapper centres content within
90rem; titles are limited to 24ch and descriptions to 60ch. Upgrade older authored
HTML to the wrapper when updating assets; Razor/Nunjucks generate it automatically.
Legacy flat HTML retains horizontal gutters, but needs the wrapper for centred
content at wider widths.
`govuk-link dfe-hero__action` gives a prominent link a 44px minimum height.
Keep accessible visible labels, native focus styling and new-tab warnings.

## Filter and vertical option selects

`dfeFilter` / `<dfe-filter>` renders a permanent, labelled panel with a GET form
and bottom Apply filters action. Required options are `id`, `label` and `action`.
Optional `clearHref` / `clear-href` adds a native Clear all link. URLs are validated.
Do not nest the component inside another form.

Place the panel first inside `.dfe-filter-layout` and the list or content second,
inside `.dfe-filter-layout__content`. The panel is 18rem wide and stacks above
the content when the container is 40rem wide or less, including at larger text sizes.

Compose applied filters using `dfeChipGroup` and removable `dfeChip` links within
`.dfe-filter__selected`. Stack `dfeOptionSelect` groups vertically below them.
Their left-aligned GOV.UK checkbox rows have 44px labels and native collapsible
headings. Optional search filters visible choices without changing checked values
or submitting the form; `searchable: false` disables it.

The service owns results, validation, applied state and removal URLs. Preserve
remaining filters when removing one chip; Clear all removes all filters. Native
submission, removal and collapse work without JavaScript. Do not move focus to
the results after applying. The DSL Filter page demonstrates real catalogue URLs.

Authored legacy `details.dfe-filter` markup should be upgraded to
`section.dfe-filter` with `.dfe-filter__header` / `.dfe-filter__title`,
`form.dfe-filter__content` and `.dfe-filter__actions`. Associate the section with
its heading using `aria-labelledby`. Razor/Nunjucks generate these wrappers;
legacy disclosure styles remain available.

## Modal

Use modals in internal case-management or admin tools for contextual information
and quick, repetitive actions. Do not use them for form-based transactional
services: use a check your answers page and change links. Avoid complex forms,
multi-step journeys and nested dialogs. A single amendment option may be appropriate;
associate a footer submit button with its body form using the native `form` attribute.

`dfeModal` / `<dfe-modal>` requires `id` and `title`. `position` supports `bottom`,
`top` and `middle` (default). `size` supports `small` (24rem), `medium` (42rem,
default) and `large` (64rem), constrained to the viewport. A labelled 44px X
button is at the top right; the default footer contains Close.

Supply trusted footer actions with `<dfe-modal-footer>` inside `<dfe-modal>`.
Nunjucks uses named caller slots:

```njk
{% from "dfe-frontend3/nunjucks/components/modal/macro.njk" import dfeModal %}
{% call(slot) dfeModal({ id: "case-help", title: "About this case",
  position: "middle", size: "medium", customFooter: true }) %}
  {% if slot == "footer" %}
    <button class="govuk-button govuk-button--secondary" type="button"
      data-dfe-dialog-close disabled>Close</button>
  {% else %}
    <p class="govuk-body">Contextual case information.</p>
  {% endif %}
{% endcall %}
```

Ordinary caller-only Nunjucks and Razor child content retain the default footer.
Encode service data in all child markup. Authored HTML uses `.dfe-modal__header`,
`.dfe-modal__title`, `.dfe-modal__close`, `.dfe-dialog__body` and
`.dfe-modal__footer`. Preserve the labelled native dialog and
`data-dfe-dialog-close` / `data-dfe-dialog-open` hooks.

`initDialogs()` (also in `initComponents()`) enables JS-only controls, opens native
modal dialogs and restores focus after Escape or dismissal. Without JavaScript,
content remains inline; initially disable open and close controls.
The body scrolls independently; short viewports or tall headings and footers allow
the whole dialog to scroll so every action remains reachable.

For Remove or Delete, name the item and explain irreversible consequences.
Use a GOV.UK warning button and initially focus Cancel (`autofocus` on the
initially-disabled dismissal button). Your service owns permissions, CSRF,
execution and errors. The DSL warning example deliberately disables deletion.
Context blades retain their existing API and rendering.

## Additional components

Header variants are composable through `dfeHeader`: `searchAction` enables the
search box; boolean `searchIcon` opens it through a native Search disclosure.
`profileUrl` and optional `profileText` add an account link. Boolean `showMenu`
and optional `menuLabel` open trusted call-block content, grouped with
`dfe-mega-menu__group` and GOV.UK headings/lists/links.

`signInUrl` is a link; `signOutAction` is a root-relative POST action. Set one,
not both. Sign out requires a fresh service-generated `signOutToken`;
`signOutTokenName` defaults to `__RequestVerificationToken`. Validate CSRF and
authorisation in your service; the header does not implement authentication.

Native disclosures work without JavaScript. `initHeaders()` (included in
`initComponents()`) adds Escape/focus restoration, outside-click closing and
one open disclosure per header. Search icon requires `searchAction`.

Use the component macros at
`dfe-frontend3/nunjucks/components/<component>/macro.njk` and initialise browser
enhancements once with `initComponents(document)` from the package entry point.
DSL provides live examples and equivalent Razor, Nunjucks and HTML for all
26 additional components, including the admin Toolbar, card grids, chips and document collections.

Native controls, semantic GOV.UK tables and disclosures are reused. Single
autocomplete/user picker controls submit stable option values, not typed labels.
Dialogs use native modality and return focus. Reorderable lists offer move
buttons as well as dragging; services own persistence and validation.

Table search, sort and DataTables are opt-in. For the optional integration,
install DataTables in the service and pass its constructor to
`initDataTables(DataTable, document)`. Material Symbols for Print are also a
service addition. Neither library nor its assets are bundled in this package.

Keep labels visible, unique ids and proper headings. Test with real service
content and assistive technology; component checks alone do not certify
WCAG 2.2 AA conformance.

## Chips

Use `<dfe-chip text="Security" selected="true" remove-href="/standards?category=commercial" />`
or `dfeChip({ text: 'Security', selected: true, removeHref: '/standards?category=commercial' })`
to show an applied filter. Import the macro from `components/chips/macro.njk`.
`text` is required; `selected` defaults to false. Omit the removal URL for a
static chip, or use `href` for a linked chip. `href` and `removeHref` are mutually
exclusive to avoid nested anchors. `removeText` defaults to `Remove`; the
accessible removal name always includes the visible chip text.

Your service generates removal URLs that retain every other applied filter.
Native removal links update the server/query state and work without JavaScript.
Do not merely delete the chip from the DOM or treat static chips as form inputs.
Use real form controls for selecting values.

Optional `imageSrc` / `image-src` requires explicit `imageAlt` / `image-alt`.
Trusted child markup may provide a decorative `dfe-chip__icon`. Keep image/icon
alternatives appropriate; never put controls inside a linked chip.
`dfeChipGroup({ label })` from `components/chip-group/macro.njk` and Razor
`<dfe-chip-group label="Selected filters">` wrap `li` children. The wrapping list
uses `role="list"` to preserve Safari list semantics without visible markers.

HTML uses `dfe-chip`, `dfe-chip__text`, optional `dfe-chip--selected` and, for
removal, `dfe-chip--removable` with a separate `govuk-link dfe-chip__remove`
anchor and a meaningful accessible name. Use `size: 'standard'` (the default)
or `size: 'large'`; Razor uses `size="large"` and HTML adds `dfe-chip--large`.
Standard chips are 40px high and large chips 44px at the default text size,
with the same height for plain, linked, selected, image and removable variants.
Long labels wrap and the chip grows rather than clipping text. Removal controls
exceed the WCAG 2.2 AA 24px minimum target size.
Retain GOV.UK link focus styles. No JavaScript enhancement is needed.
Documentation demonstrations stay on the component page; real services supply
their own URLs and apply the underlying filters when a chip is removed.

## Cards

The existing `title`, optional `href` and `headingLevel` card API is unchanged.
Razor uses `<dfe-card>`; Nunjucks uses a `dfeCard()` call block. Both render an
article with a `dfe-card__body` containing its heading and trusted authored body.

Optional `header` and `footer` are encoded, non-empty plain text. `imageSrc`
(`image-src` in Razor) requires explicit `imageAlt` / `image-alt`; use an empty
string for decorative images. Images retain their natural proportions.
URLs use the same root-relative/HTTP(S) validation as other components.

Set `fullLink: true` / `full-link="true"` with `href` for a native stretched
title link covering the card. HTML adds `dfe-card--linked` to the article and
`dfe-card__link` to its title anchor. Tab/Enter and modified clicks remain native,
and focus outlines the card. Prefer one destination; do not nest controls in
anchors or add JavaScript click handlers. Other native controls are layered
above the stretched link, but prefer ordinary cards for multiple actions.

Wrap cards in `<dfe-card-grid>` or a `dfeCardGrid()` call block imported from
`dfe-frontend3/nunjucks/components/card-grid/macro.njk`. HTML uses a
`dfe-card-grid` div with direct card children. The responsive grid adapts to
its container and aligns card footers. Put native links/buttons/forms inside
`dfe-card__actions`; use upstream GOV.UK controls and real service actions.

Standalone cards, including a grid with one card, default to an 18rem width.
When the container is narrower, the card fills its available width without
overflowing. Multi-card grids stretch cards to fill their responsive columns.

For HTML, images, `dfe-card__header`, `dfe-card__body` and
`dfe-card__footer` are direct children of `dfe-card`. Rich authored header/footer
markup is supported in HTML; helper text parameters never accept raw HTML.
Older flat HTML cards keep their padding. No JavaScript or theme variants are
provided. DSL documents all seven variants.

## Badge

Badges use original DfE outlined-pill styling, not GOV.UK Tag markup or styles.
Razor `<dfe-badge text="High" variant="red">` and Nunjucks
`dfeBadge({ text: 'High', variant: 'red' })` render a non-interactive `span`.
HTML uses `dfe-badge` with an optional `dfe-badge--<colour>` modifier; remove
legacy `govuk-tag` and `govuk-tag--<colour>` classes from badge markup.

Supported variants are `red`, `amber`, `green`, `grey`, `blue` and `yellow`; the
default is blue. Amber uses the yellow palette; `yellow` remains supported for
compatibility. All use dark text, pale backgrounds and a visible outline.

Use Red / Amber / Green labels where that scale has a defined meaning, or
High / Medium / Low for priority or severity. Describe meaning in visible text,
not colour alone. Counts can be `1`, `250` or `1.2K`; put them next to a meaningful
label such as Notifications or Results. Explain abbreviated counts and use the
full number when precision matters.

Do not use badges for statuses such as Complete or Incomplete: use the
[GOV.UK Tag](https://design-system.service.gov.uk/components/tag/) instead.
Do not make badges focusable or add button/status roles. No JavaScript is needed.

## Back to top

`dfeBackToTop({ target: '#main-content' })` renders the existing link. Add
`fixed: true` for a blue, bottom-right pill with a decorative arrow. Razor uses
`<dfe-back-to-top fixed="true">`; HTML adds `dfe-back-to-top--fixed` to the
existing anchor. Keep visible link text and an existing fragment target.

Initialise `initComponents()` or `initBackToTop()` to show the pill when the
target is 240px above its scrolling viewport (or its own content has scrolled
240px), including full-width panes. Activation returns focus to the target;
the focused pill is not hidden until focus moves away. Without JavaScript it
remains a native link. Use one fixed pill per page, check it does not cover
other controls at zoom/mobile widths, and retain GOV.UK focus styling.

## Sub navigation

Sub navigation shares the `dfe-page-navigation` presentation. The
`dfeSubNavigation` macro accepts a required `label` and optional boolean `sticky`
(default `false`). Supply a call block of `li` elements with ordinary links and
`aria-current="page"` on the current destination. Razor uses
`<dfe-sub-navigation label="Pages" sticky="true">`.

Initialise `initComponents()` or `initSubNavigation()` for responsive overflow:
links that do not fit move, in order, into a native **More** disclosure. Tab
reaches its links; Enter/Space toggles More and Escape closes it and restores
focus. Resizing and font loading recalculate the list without cloning links.
Without JavaScript, all links stay in a horizontally scrollable list.
For HTML use `dfe-sub-navigation dfe-page-navigation` with
`data-dfe-sub-navigation`, adding `dfe-page-navigation--static` for normal mode.
Sticky mode needs a scrolling ancestor and enough parent content.

## Nunjucks

Install this npm package with `govuk-frontend` 6.6 or later in version 6 and
`nunjucks` 3.2.4 or later in version 3. Register the validation filters once:

```js
import nunjucks from 'nunjucks';
import { configureNunjucks } from 'dfe-frontend3/nunjucks';

const environment = configureNunjucks(nunjucks.configure([
  'views', 'node_modules', 'node_modules/govuk-frontend/dist'
], { autoescape: true }));
```

```njk
{% from "dfe-frontend3/nunjucks/components/header/macro.njk" import dfeHeader %}
{% from "dfe-frontend3/nunjucks/components/footer/macro.njk" import dfeFooter %}
{% from "dfe-frontend3/nunjucks/components/page-header/macro.njk" import dfePageHeader %}

{{ dfeHeader({ homeUrl: "/", searchAction: "/search", searchQuery: query }) }}
{{ dfePageHeader({ title: "Example page", description: "A short introduction." }) }}
{{ dfeFooter({ links: [{ href: "/support", text: "Support" }] }) }}
```

Header options: `homeUrl` (default `/`), `logoUrl` (default
`/assets/dfe-logo-white.png`), `serviceName`, `searchAction`, `searchQuery`,
`searchLabel` (default `Search this service`), `searchSuggestionsUrl` (optional
root-relative URL without a fragment). Omit `searchAction` to omit search.
`serviceName` uses the upstream GOV.UK service-navigation macro.

Footer options: `links` (default empty array) of `{href, text}` objects and
`heading` (default `Support links`). Links render inline. A `call` block adds
trusted service-owned content; licensing is not supplied automatically.

Page-header options: required `title`, optional `description` and `id`,
`isDocumentation` (boolean, default false). A `call` block inserts trusted
child markup before the title, suitable for the upstream breadcrumbs macro.

URLs must be root-relative or HTTP(S), without control characters, whitespace
or backslashes. Invalid options throw rendering errors. Keep autoescaping
enabled and never mark untrusted values as safe. Serve the packaged assets at
your chosen public URLs. Nunjucks renders on the server; macros are not browser
scripts and do not replace the GOV.UK stylesheet or JavaScript.

## Context menu

Use a native text button (default) or a `more_vert` icon button:

```njk
{% from "dfe-frontend3/nunjucks/components/context-menu/macro.njk" import dfeContextMenu %}
{% call dfeContextMenu({ label: "Actions for this review", icon: true }) %}
  <li><a class="govuk-link" href="/review/edit">Edit review</a></li>
{% endcall %}
```

Razor: `<dfe-context-menu label="Actions for this review" icon="true">`
with trusted `li` children. `label` defaults to `Actions`; `icon` defaults false.
Install your service-owned Material Symbols font for `more_vert`, following
the DSL Iconography guidance. The glyph is decorative; the hidden label names
the button for screen readers and voice users.

HTML uses `div.dfe-context-menu[data-dfe-context-menu]`, a
`button.govuk-button.govuk-button--secondary.dfe-context-menu__toggle[type=button][disabled]`,
and `ul.dfe-context-menu__list[role=list][aria-label]`. Icon wrappers add
`dfe-context-menu--icon`; the button contains an aria-hidden
`span.material-symbols-outlined` with `more_vert` and a
`span.govuk-visually-hidden` with the label.

`initComponents()` / `initContextMenus()` enables the trigger and hides the list,
then manages its unique ID, `aria-controls` and `aria-expanded`. Without
JavaScript, actions remain visible and usable beneath a disabled trigger.
Existing native `details[data-dfe-context-menu]` markup remains supported.
When migrating compiled HTML, update markup and scripts together.

Click, Enter and Space toggle. ArrowDown/ArrowUp enter the first/last action;
Arrow keys wrap and Home/End move within links/buttons. Tab remains native.
Escape restores trigger focus; outside pointer/focus closes without stealing
focus. Selecting an action closes without overriding focus moved by service code.
Inputs retain their native keys. There are no ARIA menu/menuitem roles or traps.

The popup is viewport-positioned, wraps long labels and scrolls when necessary.
Native popovers escape clipping where supported; other browsers use fixed
positioning. Controls have 44px minimum targets. Service-owned forms may use
`dfe-context-menu__item` on their action buttons. Use disabled native buttons,
not fake disabled links. Services own permissions, CSRF, validation and actions.
Do not hide essential actions exclusively in a popup.

## Stepper

Stepper shows ordered workflow steps, with automatic decorative numbering,
visible statuses and optional native links. It needs no JavaScript.

```njk
{% from "dfe-frontend3/nunjucks/components/stepper/macro.njk" import dfeStepper %}
{% from "dfe-frontend3/nunjucks/components/step/macro.njk" import dfeStep %}
{% call dfeStepper({ label: "Service delivery steps", horizontal: true }) %}
  {{ dfeStep({ title: "Plan service", status: "complete" }) }}
  {{ dfeStep({ title: "Design service", status: "current", href: "/design" }) }}
  {{ dfeStep({ title: "Build service" }) }}
{% endcall %}
```

Razor uses `<dfe-stepper label="Service delivery steps" horizontal="true">`
with `<dfe-step title="Design service" status="current" href="/design" />`
children. `label` and each step's `title` are required.

- `horizontal` defaults to false. At 40rem of available container space, up to
  five steps become horizontal; narrower containers and longer sequences stay
  vertical. Unsupported container queries safely retain the vertical layout.
- `status`: complete, current, pending (default) or error. Each has meaningful
  visible status text. Optional non-empty `statusText` / `status-text` can
  translate or clarify it; do not rely on colour alone.
- Mark at most one step `current`; it receives `aria-current="step"`.
- `description`: optional non-empty encoded plain text. A trusted child slot
  can add service-owned help or actions.
- `href`: optional root-relative/HTTP(S) page URL or valid `#fragment`. Only
  link to available steps. Native links support Tab/Enter and retain GOV.UK
  focus styles. Do not add button, tablist or wizard roles.

HTML uses `div.dfe-stepper` (optional `dfe-stepper--horizontal`),
`ol.dfe-stepper__list[role="list"][aria-label]`, and
`li.dfe-stepper__item.dfe-stepper__item--<status>`. Each item has an empty
`span.dfe-stepper__number[aria-hidden="true"]` and a
`div.dfe-stepper__content` containing the title, status and optional description.
Numbers are CSS counters; the native ordered list retains semantic ordering.
Static steps are not focusable. Test long labels, zoom and assistive technology.

Services own validation, saving, permissions and forward/back behaviour.
Stepper is not a form controller or an unordered task list.

Timeline is no longer listed in DSL; its old URL redirects to Stepper.
Legacy `dfe-timeline`, `dfeTimeline()` and `.dfe-timeline` styles remain available
for compatibility. Convert chronological events to workflow steps deliberately,
using the new markup rather than simply changing a class or macro name.

## Progress

Native `<progress>` retains the required visible label and the existing
`id`, `label`, `value` (default 0) and `max` (default 100) API.

```njk
{% from "dfe-frontend3/nunjucks/components/progress/macro.njk" import dfeProgress %}
{{ dfeProgress({ id: "review-progress", label: "Review completion",
  value: 3, max: 5, colour: "green", size: "large", showPercentage: true }) }}
```

Razor: `<dfe-progress id="review-progress" label="Review completion"
value="3" max="5" colour="green" size="large" show-percentage="true" />`.
HTML uses a `div.dfe-progress`, associated `label.govuk-label`,
`progress.dfe-progress__bar` and `span.dfe-progress__text` outside the bar.

- `colour`: blue, green, yellow, red, purple or grey; omission uses the brand
  token. Add `dfe-progress--<colour>` to the HTML wrapper. Yellow uses its darker
  shade for fill/track contrast. Never communicate status through colour alone.
- `size`: small, normal (default) or large. HTML adds `dfe-progress--small`
  or `dfe-progress--large`. Bars fit their container up to 30rem.
- `showPercentage` / `show-percentage`: rounded percentage instead of counts.
- `text`: optional non-empty plain-text override of the visible description
  and native `aria-valuetext`. Include accurate numbers and meaningful status.
- `striped`: static texture; HTML adds `dfe-progress--striped`.
- `animated`: also enables stripes; HTML adds both `dfe-progress--striped`
  and `dfe-progress--animated`. Decorative animation stops after 4.5 seconds
  and is disabled with reduced motion.
- `indeterminate`: omit the native `value` attribute for unknown completion.
  The static hatched track and default `In progress` text do not suggest a
  known percentage. `text` can describe the activity. A nonzero value or
  `showPercentage` is invalid.

No JavaScript or inline styles are needed. Native bars are not tab stops;
do not add redundant progressbar roles. Keep labels outside the fill so they
remain readable at low values and zoom. Use separate labelled bars for
multiple workstreams, and service-owned live announcements only when useful.
Test real state updates, browser engines, forced colours and assistive technology.

## Searching a service

Header search uses a compact, borderless white input and a pale-blue submit
button with a blue search icon, matching Deliver good DfE services. Controls
retain a 44px minimum target rather than the reference's 40px controls.
The input respects the configured typeface and offers a mobile Search key.
Existing Razor, Nunjucks and authored HTML receive this style from the shared
stylesheet; no service-specific copy of the header or search styles is needed.

Use `searchAction` / `search-action` to show the input when search is a frequent,
important route through the service. Add `searchIcon: true` / `search-icon="true"`
for a secondary entry point: the labelled native disclosure opens the same form.
Do not hide a core task behind an icon simply to save space. Both variants work
without JavaScript and submit `GET ?q=...` to a service-owned results page.
Traditional search does not require JavaScript or a suggestions endpoint.

### Autocomplete search

Set `searchSuggestionsUrl` in the header macro (or
`data-dfe-search-suggestions="/search/suggestions"` on an HTML search form),
then initialise after rendering:

```js
import { initHeaderSearch } from 'dfe-frontend3';
initHeaderSearch();
```

Your same-origin endpoint receives `GET ?q=...` after a 200ms typing pause, for
queries of 2 to 100 characters. Return a JSON array of up to eight
`{title, url, description}` pages; description is optional plain text and URLs
must be on the service's origin. Return `[]` for no matches and do not cache
responses. Rendering uses text, never HTML. The component does not store search
history or call an external suggestion provider.

Up/Down choose a page, Enter opens it, and Escape dismisses the list. Enter
without a selected page, the Search button and no-JavaScript usage retain the
normal GET form. Focus stays in the labelled input and results are announced.
Changed queries cancel pending requests. Failures, including a five-second
timeout, show an explicit message while keeping normal search available.
