# DfE Frontend 3

DfE Frontend 3 is a reusable design system distributed as an npm package and a
.NET Razor Class Library. Its generated browser assets can also be hosted
directly or served by a CDN.

The initial foundation includes the DfE Header and Footer, a configurable Inter
font mode, and a public CSS/TypeScript package. The header uses GOV.UK
Frontend's header component and styles, replacing only its logo with the DfE
logo. DfE Frontend does not redefine or copy the GOV.UK header CSS.

## Requirements

- .NET 10 SDK
- Node.js 14.17 or newer and npm
- GOV.UK Frontend 6.6.0 styles and assets in the consuming service (as in DSL).
  Load its stylesheet before the DfE stylesheet; it is not bundled here.

## Build and package

```sh
npm run install:frontend
npm run build
npm run test:frontend
dotnet test DfEFrontend3.slnx
npm run pack:npm
npm run pack:nuget
```

`npm run build` compiles the browser entry point, prepares the npm `dist/`
directory, and stages the same assets in the Razor Class Library's static web
assets directory. Generated output is ignored by git.

The npm package contains compiled JavaScript, CSS, the DfE logo, and the
Inter font files. `npm run pack:nuget` creates the Razor Class Library package
in `artifacts/`. The same static assets can be published from npm's `dist/`
directory to a CDN or copied into a service's static files.

## Component library

### Header variants

The GOV.UK-based DfE header supports basic, visible search, search-icon,
profile, mega-menu and sign-in/sign-out variants. Options are composable:
Razor `search-icon` / Nunjucks `searchIcon` and `show-menu` / `showMenu` are
booleans, default false. Search icon requires `search-action` / `searchAction`.
`profile-url` / `profileUrl` enables a link; `profile-text` / `profileText`
defaults to Your profile. Mega menu uses trusted child content (a Nunjucks
call block), with `dfe-mega-menu__group` and existing GOV.UK headings/list/link
classes. `menu-label` / `menuLabel` defaults to Menu.

`sign-in-url` / `signInUrl` renders a link. `sign-out-action` / `signOutAction`
renders a POST form and must be root-relative. Do not set both.
Razor generates an ASP.NET Core antiforgery token using the current view context.
Nunjucks requires a service-generated `signOutToken` and supports
`signOutTokenName` (default `__RequestVerificationToken`). Services validate
CSRF and authorisation and own all authentication/session behaviour.

Search and Menu use native details and work without JavaScript.
`initComponents()` includes `initHeaders()` for outside-click closing,
Escape/focus restoration and one open header disclosure at a time.
Autocomplete consumes Escape before the containing Search disclosure.
Use service navigation separately. These are DfE-specific tools, not copies
of GOV.UK's global topic menu. Follow the upstream domain/branding guidance.

The library includes Back to top, Badge, Card, Downloads, Hero, Context menu,
Side navigation, Modal, Context blade, Stat card, Sub navigation, Filter,
Table, Stepper, Progress, Toggle switch, User picker, Autocomplete,
Intervention, Option select, Print, Reorderable list and an admin Toolbar.
Razor tag helpers, Nunjucks macros and compiled HTML/CSS/JavaScript use the
same semantic markup contracts; DSL documents every implementation.

Back to top retains its normal link by default. Set Razor `fixed="true"` or
Nunjucks `fixed: true` for the blue, bottom-right pill; HTML adds
`dfe-back-to-top--fixed` and a decorative arrow. `initComponents()` or
`initBackToTop()` shows the pill after scrolling 240px past the target, including
in full-width content panes, and returns keyboard focus to the target.
Without JavaScript the pill remains a usable native link. Use one fixed pill
per page and check that it does not obscure other content or controls.

Chips represent applied filter values, with optional native removal links,
images, icons and selected styling. Razor `<dfe-chip>` and Nunjucks `dfeChip()`
share the same markup; `<dfe-chip-group>` / `dfeChipGroup()` provide wrapping
lists. Sizes are standard (40px) and large (44px), consistent across variants.
Services own removal URLs and preserve other filters. Documentation demos stay
on their component page. No JavaScript is needed.
See [chip guidance](packages/frontend/README.md#chips).

Cards support single cards, responsive grids, images, native full-card links,
headers, footers and action regions. The title/link API is unchanged; optional
header/footer text is encoded and images require explicit alternative text.
Razor `<dfe-card-grid>` and Nunjucks `dfeCardGrid()` provide the shared grid.
Cards do not require JavaScript and have no theme variants.
Standalone cards use an 18rem width, capped at their container's width;
multi-card grids fill their responsive columns.
See [card guidance](packages/frontend/README.md#cards) for composition and HTML.

Progress retains native semantics and its existing value/max API. It adds six
colour options, small/normal/large sizes, percentage or custom value text,
static stripes, brief reduced-motion-aware animation and indeterminate states.
Labels remain outside the bars; no JavaScript or inline styles are needed.
See [progress guidance](packages/frontend/README.md#progress).

Stepper replaces Timeline in DSL with ordered workflow steps, visible status,
optional descriptions and native links. Its horizontal variant adapts to
container space and text zoom. Legacy Timeline APIs and styles are retained
for existing consumers; the DSL Timeline URL redirects to Stepper.
See [stepper guidance](packages/frontend/README.md#stepper).

Context menus use native text or `more_vert` icon buttons and viewport-positioned
action lists. Enhancement supports Escape, outside dismissal and arrow navigation;
actions remain usable without JavaScript. Legacy details markup remains supported.
See [context menu guidance](packages/frontend/README.md#context-menu).

Badges have their own compact, outlined-pill styling, distinct from GOV.UK Tag.
The existing `text` and optional `variant` API is unchanged; the default is blue.
HTML now uses a `span` with `dfe-badge` and optional `dfe-badge--<colour>` classes,
not `govuk-tag`. See the frontend package README for markup migration guidance.

Styles follow atomic folders: native controls in `atoms`, content compositions
in `molecules` and composite interactions in `organisms`. Existing GOV.UK
controls, buttons and tables are reused rather than copied.

```js
import { initComponents } from 'dfe-frontend3';
initComponents(document);
```

Initialise after rendering. Native links, checkboxes, selects and disclosures
remain usable without JavaScript; dialog content is initially inline.
Reordering, print buttons, sorting and autocomplete are enhancements.
Move buttons provide a keyboard/touch alternative to dragging. Services own
user options, filtering endpoints, permissions, saving and server validation.

Table search/sort are opt-in. `initDataTables(DataTable, document)` accepts an
optional service-owned DataTables constructor for marked tables. DataTables,
jQuery and Material Symbols are not bundled runtime dependencies. The Print
component has visible text and a decorative Material icon; follow DSL
Iconography to install its optional font.

These components target WCAG 2.2 AA. Test real service content and assistive
technology before claiming conformance; voice-friendly visible names and
keyboard tests are not voice-device certification.

## Local CDN development

From `DfEFrontend3`, start the local static asset server:

```sh
npm run serve
```

This builds the assets first, then serves them on loopback at
`http://localhost:5181/dfe-frontend/0.1.0/`. The version comes from the browser
package manifest. For example:

- `http://localhost:5181/dfe-frontend/0.1.0/dfe-frontend.css`
- `http://localhost:5181/dfe-frontend/0.1.0/index.js`
- `http://localhost:5181/dfe-frontend/0.1.0/assets/dfe-logo-white.png`

In another terminal, from `DSL`, run:

```sh
dotnet run --project src/DesignStandardsLibrary.Web --launch-profile local-cdn
```

Open `http://localhost:5080`. Stop any DSL instance already using that port
before switching profiles. This opt-in profile loads DfE CSS, JavaScript,
the logo, and Inter fonts from the local server. Existing GOV.UK assets remain
self-hosted for components that DSL still uses. Normal profiles are unchanged.

After editing frontend source, run `npm run build` in another terminal and
refresh DSL. The server reads the built files on each request and sends
`Cache-Control: no-store`; it is not an auto-rebuilding watcher. It allows
cross-origin asset requests, including fonts and ES modules, but exposes only
the compiled `dist/` directory, with no directory listing.

This is a local CDN substitute, not an actual caching/edge CDN or production
server. It must remain bound to loopback. DSL accepts this override only in
Development and only for HTTP(S) loopback URLs. When changing package versions,
update the versioned URL in DSL's `local-cdn` launch profile as well.

## Colour tokens

`--dfe-color-brand` aliases `--dfe-color-blue`, GOV.UK primary blue (`#1d70b8`).
The build uses the installed GOV.UK Frontend public Sass colour function to
generate all 11 web-palette families and their available tints, shades and
accents. For example, use `--dfe-color-blue-tint-25` or
`--dfe-color-blue-shade-50`. No additional variants are invented for brown,
black or white. Sass is a build-time dependency, not a browser dependency.

These palette values appear in the distributed stylesheet, generated token
manifest and NuGet metadata. Other existing semantic colour tokens retain their
values. Use palette tokens for appropriate service-owned elements, not to
override upstream component styles; check contrast and functional colour intent.

## npm usage

Install `dfe-frontend3`, then import its stylesheet and font preference helper:

```js
import 'dfe-frontend3/styles.css';
import { setInterFont } from 'dfe-frontend3';

setInterFont(true);
```

Use the component classes in markup:

```html
<header class="govuk-header">
  <div class="govuk-header__container govuk-width-container">
    <div class="govuk-header__logo">
      <a class="govuk-header__homepage-link dfe-logo-link" href="/">
        <img class="govuk-header__logotype" src="/assets/dfe-logo-white.png"
             alt="Department for Education" width="276" height="30">
      </a>
    </div>
  </div>
</header>
```

For static/CDN delivery, link to `dfe-frontend.css` and serve the adjacent
`assets/` directory at the same relative path.

The `dfe-logo-link` class turns the transparent white logo black when its link
has focus, using a CSS filter without another image request. GOV.UK provides
the yellow focus background and focus indicator; the logo stays white when
the link is not focused. The Razor header tag helper adds this class for you.

## Nunjucks usage

The npm package also ships `dfeHeader`, `dfeFooter` and `dfePageHeader` macros
under `nunjucks/components/`. See `packages/frontend/README.md` for imports,
server-side environment setup and options. Register `configureNunjucks` from
`dfe-frontend3/nunjucks` before rendering and keep automatic escaping enabled.
The optional Nunjucks and GOV.UK npm peers are not bundled into browser assets.
The header reuses the upstream service-navigation macro; DfE templates compose
the existing DfE markup and GOV.UK classes, without copying GOV.UK templates.

## ASP.NET Core usage

Reference the `DfE.Frontend3` NuGet package, register its options, and register
its tag helpers in `_ViewImports.cshtml`:

```csharp
builder.Services.AddDfEFrontend(options =>
{
    options.UseInterFont = true;
});
```

```razor
@addTagHelper *, DfE.Frontend3
```

The `html` tag helper sets `data-dfe-font="inter"` by default. Set
`UseInterFont = false` for services that should use the system font stack. Load
the packaged stylesheet from
`/_content/DfE.Frontend3/dfe-frontend.css`.

The header relies on the consuming service's GOV.UK stylesheet. When
`service-name` is supplied, the tag helper renders it in a separate GOV.UK
service navigation below the header, not inside the masthead.

```razor
<dfe-header service-name="Example service" home-url="/"
            search-action="/search" search-label="Search this service"
            search-query="@Model.Query" />
<main id="main-content">
    @RenderBody()
</main>
<dfe-footer>
    <a href="/accessibility">Accessibility</a>
</dfe-footer>
```

Search is optional: omit `search-action` to hide it. When enabled, the shared
header renders an accessible GET form with the query parameter `q`, aligned
right on desktop and stacked below the logo on narrow screens. The consuming
application implements the search endpoint; the component does not index
content. Search actions use the same safe URL validation as other header links.
This enables the DfE header-search variant: a white search field joined to a
square magnifying-glass submit button whose transparent background matches the
header. Hover and focus use GOV.UK blue shade-50 (`#0f385c`), retaining a white
icon and a yellow keyboard-focus outline. A visually hidden
"Search" label preserves the button's accessible name and the target remains
at least 44 by 44 CSS pixels. It needs no JavaScript or external icon library.
Markup and styles are owned by DfEFrontend3; consumers should not recreate the
search button locally.

Autocomplete is optional: add `search-suggestions-url="/search/suggestions"`
in Razor, `searchSuggestionsUrl` in Nunjucks, or
`data-dfe-search-suggestions` on the HTML form, then call `initHeaderSearch()`
from the browser entry point. The same-origin service endpoint receives `q`
and returns up to eight `{title, url, description}` pages; description is optional.
Queries of 2 to 100 characters are debounced by 200ms, and responses must not
be cached. Arrow keys choose a page, Enter opens it and Escape dismisses the
list; unselected Enter and the button keep the normal search. Requests are
cancelled when queries change and failures are reported explicitly. The
component does not store search history. See `packages/frontend/README.md`
and DSL's header reference for complete setup and the JSON contract.

Use the shared page header for consistent title, description and breadcrumb
spacing. Child content appears before the title:

```razor
<dfe-page-header title="Page title" description="A short introduction.">
    <nav class="govuk-breadcrumbs" aria-label="Breadcrumb">
        <ol class="govuk-breadcrumbs__list">
            <li class="govuk-breadcrumbs__list-item">
                <a class="govuk-breadcrumbs__link" href="/">Home</a>
            </li>
        </ol>
    </nav>
</dfe-page-header>
```

Non-Razor consumers can use `dfe-page-header`, `dfe-page-header__title` and
`dfe-page-header__description` on equivalent header, heading and paragraph
elements. `dfe-link-list` and `dfe-search-results` provide shared list layouts;
search result headings and descriptions use `dfe-search-results__title` and
`dfe-search-results__description`.

### Documentation pages and in-page navigation

Sub navigation uses the same presentation as `dfe-page-navigation` for ordinary
page links. Its Razor `sticky` / Nunjucks `sticky` option defaults to `false`;
set it to `true` to stick to the top of the scrolling ancestor. HTML uses
`dfe-sub-navigation dfe-page-navigation` and `data-dfe-sub-navigation`, with
`dfe-page-navigation--static` for the normal variant.

`initComponents()` includes `initSubNavigation()`. It and in-page navigation
share responsive overflow: links that do not fit move into a native **More**
disclosure, retaining order, current-page attributes and focus on resize.
Tab reaches links, Enter/Space toggles More, and Escape closes it and focuses
More. Without JavaScript the complete list remains horizontally scrollable.
Keep sticky navigation inside a scrolling ancestor with sufficient parent
content and test overflow, zoom and keyboard focus in your service.

The compact page header remains the default. Use `is-documentation="true"`
and `id="overview"` for a larger documentation title and a return-to-top
target. Non-Razor consumers use `dfe-page-header--documentation` on the header.
Place the title, menu and body in the same `dfe-documentation` wrapper:

```html
<div class="dfe-documentation">
  <header class="dfe-page-header dfe-page-header--documentation" id="overview">
    <h1 class="dfe-page-header__title">Documentation title</h1>
  </header>
  <nav class="dfe-page-navigation" aria-label="On this page" data-dfe-page-navigation>
    <ul>
      <li><a class="govuk-link" href="#overview">Overview</a></li>
      <li><a class="govuk-link" href="#usage">Usage</a></li>
    </ul>
  </nav>
  <div class="dfe-documentation__body">
    <h2 class="govuk-heading-m" id="usage">Usage</h2>
    <p class="govuk-body">Readable-width explanation.</p>
  </div>
</div>
```

```js
import { initPageNavigation } from 'dfe-frontend3';
initPageNavigation();
```

For a nested scrolling pane, pass its element as the second argument:
`initPageNavigation(document, scrollContainer)`. The component observes that
pane as well as the window. If responsive CSS changes the pane's overflow to
`visible`, tracking uses the document instead. Apply reduced-motion-aware
`scroll-behavior` to your pane if smooth scrolling is desired.

The title scrolls away; the menu sticks to the viewport top until the end of
its container. It scrolls horizontally on narrow screens. Native fragment
links work without JavaScript. Initialization adds active-section tracking
using `aria-current="location"`, keyboard focus on destinations, and measured
anchor offsets so the sticky menu does not cover headings. Missing targets
are configuration errors. Initialization is idempotent.
The active-section underline sits flush against the menu's bottom divider.

Smooth scrolling is enabled only when reduced motion is not requested.
The documentation body keeps paragraphs/lists readable while allowing code,
previews and `dfe-reference` regions containing upstream GOV.UK tables to use
the wider available content area. Keep reference regions keyboard-scrollable
with `tabindex="0"` and an accessible name.

### Generated design token reference

Browser builds generate `design-tokens.json` and colour-swatch classes from
`foundations/tokens.css`; do not maintain a second set of token values in a
consumer. The manifest is exported as `dfe-frontend3/design-tokens.json` and
is also available alongside CDN assets. The Razor package embeds the same
metadata and exposes it through `DfEDesignTokens.All` in `DfE.Frontend.Razor`.
Build browser assets before building the Razor library so this resource is
available. Current categories cover shared colour and layout tokens;
typography is described by the font configuration.

The full-width page shell uses shared CSS classes and remains framework
independent. Apply `dfe-template--full-width` to the body containing the header,
service navigation, main layout and footer:

```html
<body class="govuk-template__body dfe-template--full-width">
  <div class="dfe-layout">
    <nav class="dfe-layout__navigation" aria-label="Section">
      <div class="dfe-layout__navigation-header">
        <p class="dfe-layout__navigation-caption">In this section</p>
        <h2 class="dfe-layout__navigation-title">Section title</h2>
      </div>
      <ul>
        <li><a class="govuk-link" href="/overview" aria-current="page">Overview</a></li>
      </ul>
    </nav>
    <main class="dfe-layout__content" id="main-content">
      <div class="dfe-prose">
        <h1>Page title</h1>
        <p>Readable-width content goes here.</p>
      </div>
    </main>
  </div>
</body>
```

The root variant makes the standard GOV.UK width containers in the header,
service navigation and footer, plus the DfE footer container, span the viewport
with matching 1rem gutters. The main layout is edge-to-edge: a 16rem muted
sidebar is docked directly below service navigation, with a border separating
it from the flexible main region. The shell fills at least the viewport height,
and the sidebar stretches down to the footer. The shared
`--dfe-layout-navigation-width` token controls its width.

Use `dfe-layout__navigation-title` for the menu heading and
`dfe-layout__navigation-group-title` for optional group headings. The current
page uses `aria-current="page"` for its blue-tinted highlight and leading
border. Use `aria-current="true"` for a selected parent topic when one of its
features is the current page. GOV.UK focus styles take precedence while a
link is focused.

### Second left navigation

Add `dfe-layout--with-secondary-navigation` when a selected topic has its own
feature menu. Place both navigation regions before the main content:

```html
<div class="dfe-layout dfe-layout--with-secondary-navigation">
  <nav class="dfe-layout__navigation" aria-label="Section navigation">
    <!-- Section topics. -->
  </nav>
  <nav class="dfe-layout__navigation dfe-layout__navigation--secondary"
       aria-label="Topic navigation">
    <!-- Features of the selected topic. -->
  </nav>
  <main class="dfe-layout__content" id="main-content">
    <!-- Page header and content. -->
  </main>
</div>
```

The second sidebar reuses the shared navigation classes and active/focus
states, with a white background. Its width is controlled by
`--dfe-layout-secondary-navigation-width` (14rem by default); the first stays
16rem. At 64rem and below, the two sidebars and content stack in reading order.
The single-sidebar variant retains its 48rem breakpoint. Give the navigation
landmarks distinct names and retain a skip link to the main content.

Only add this modifier when rendering both sidebars; do not combine it with
`dfe-layout--no-navigation`. The second region may contain feature links;
interactive filter controls are not supplied by this variant.

The standalone `dfe-layout--full-width` modifier remains available when only
the main layout should be widened. For pages without a left navigation, add
`dfe-layout--no-navigation` and omit the navigation element. Navigation stacks
above the content on narrow viewports.

The main region can use all available width for tables, cards or other rich
content. Wrap prose in `dfe-prose` to limit text to 70ch rather than restricting
the entire main region. The layout does not redefine the GOV.UK header's
colours, typography or focus styles.

The static logo is available at
`/_content/DfE.Frontend3/assets/dfe-logo-white.png`.

For component documentation, `dfe-example` supplies a bordered, scrollable
preview region and `dfe-code` supplies a scrollable code block. Give scrollable
examples a descriptive accessible name and `tabindex="0"` so keyboard users
can reach their contents. Render source examples as encoded text, not raw HTML.

The code is released under the Open Government Licence v3.0. Department for
Education logos are excluded from that licence. Inter is distributed under
the SIL Open Font License 1.1; its license is included with the font assets.

## Design and contribution principles

- Design-system styles and layout variants belong in DfEFrontend3. Consuming
  applications such as DSL render shared markup/classes and supply content;
  they must not recreate or locally override component/layout CSS. Font
  integration overrides are the exception.
- Use foundations, atoms, molecules, organisms, and templates as the component
  structure grows.
- Keep design tokens and component styles owned by DfE Frontend 3. Do not copy
  GOV.UK Frontend styles or component implementations.
- Keep components accessible, composable, safe by default, and independent of
  a consuming application's framework where possible.
- Add variants as explicit component options; keep the full-width layout
  extensible for side navigation, filter navigation, and a right context panel.

Browser styles are separated into `foundations/`, `atoms/`, `organisms/`, and
`templates/` source folders, then combined into the distributable stylesheet.
Add further atoms and molecules as needed rather than keeping empty scaffold folders.

See [the specification](../Documentation/DFEF3/spec.md) for the initial
architecture and roadmap.
