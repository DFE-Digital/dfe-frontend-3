import assert from "node:assert";
import nunjucks from "nunjucks";
import { configureNunjucks } from "dfe-frontend3/nunjucks";

const environment = configureNunjucks(new nunjucks.Environment(
  new nunjucks.FileSystemLoader(["nunjucks", "node_modules/govuk-frontend/dist"]),
  { autoescape: true }
));

function render(component, name, params) {
  return environment.renderString(
    `{% from "components/${component}/macro.njk" import ${name} %}{{ ${name}(params) }}`,
    { params }
  );
}

const header = render("header", "dfeHeader", {
  homeUrl: "/",
  serviceName: "Example <service>",
  searchAction: "/search",
  searchLabel: 'Search "this" service',
  searchQuery: '"><script>alert(1)</script>'
});
assert.match(header, /class="govuk-header__homepage-link dfe-logo-link"/);
assert.match(header, /class="dfe-header-search"[^>]*method="get" action="\/search"/);
assert.match(header, /name="q" value="&quot;&gt;&lt;script&gt;/);
assert.match(header, /type="search" enterkeyhint="search" spellcheck="true"/);
assert.match(header, /govuk-service-navigation/);
assert.match(header, /Example &lt;service&gt;/);
assert.doesNotMatch(header, /<script>/);
assert.doesNotMatch(render("header", "dfeHeader", {}), /<form|govuk-service-navigation/);
assert.match(environment.renderString('{% from "components/header/macro.njk" import dfeHeader %}{{ dfeHeader() }}'), /class="govuk-header"/);
assert.throws(() => render("header", "dfeHeader", "invalid options"));

for (const option of ["homeUrl", "logoUrl", "searchAction"]) {
  for (const value of ["javascript:alert(1)", "//example.test", "/\\example.test", "/\n/example.test", ""]) {
    assert.throws(() => render("header", "dfeHeader", { [option]: value }));
  }
}
assert.match(render("header", "dfeHeader", { homeUrl: "https://example.test/" }), /href="https:\/\/example.test\/"/);
assert.match(render("header", "dfeHeader", { searchAction: "/search", searchIcon: true }),
  /<details class="dfe-header__search-toggle" data-dfe-header-disclosure>/);
assert.match(render("header", "dfeHeader", { profileUrl: "/account", profileText: "<Profile>" }), /&lt;Profile&gt;/);
assert.match(render("header", "dfeHeader", { signInUrl: "/login" }), /href="\/login">Sign in/);
const logout = render("header", "dfeHeader", { signOutAction: "/logout", signOutToken: 'a"><script>', signOutTokenName: "_csrf" });
assert.match(logout, /method="post" action="\/logout"/);
assert.match(logout, /name="_csrf" value="a&quot;&gt;&lt;script&gt;"/);
for (const params of [{ searchIcon: true }, { searchIcon: "false" }, { showMenu: "true" },
  { signInUrl: "/login", signOutAction: "/logout", signOutToken: "x" },
  { signOutAction: "/logout" }, { signOutAction: "https://other.test/logout", signOutToken: "x" },
  { signOutAction: "//other.test/logout", signOutToken: "x" }, { showMenu: true }]) {
  assert.throws(() => render("header", "dfeHeader", params));
}
const menu = environment.renderString(
  '{% from "components/header/macro.njk" import dfeHeader %}{% call dfeHeader({showMenu:true, menuLabel:"Browse", profileUrl:"/account", searchAction:"/search",searchIcon:true}) %}<div class="dfe-mega-menu__group"><a href="/guide">Guide</a></div>{% endcall %}'
);
assert.match(menu, /aria-label="Browse links"/);
assert.match(menu, /dfe-mega-menu__group/);
assert.match(menu, /dfe-header__search-toggle/);
assert.doesNotMatch(menu, /role="menu"/);

assert.match(render("header", "dfeHeader", {
  searchAction: "/search", searchSuggestionsUrl: "/search/suggestions?scope=pages&limit=8"
}), /data-dfe-search-suggestions="\/search\/suggestions\?scope=pages&amp;limit=8"/);
assert.doesNotMatch(header, /data-dfe-search-suggestions|role="combobox"/);
assert.throws(() => render("header", "dfeHeader", { searchSuggestionsUrl: "/search/suggestions" }));
for (const value of ["https://other.test/search", "//other.test/search", "/\\other.test/search", "/search\n/suggestions", "/search#fragment", ""]) {
  assert.throws(() => render("header", "dfeHeader", { searchAction: "/search", searchSuggestionsUrl: value }));
}

const footer = render("footer", "dfeFooter", { links: [{ href: "/support", text: "<Support>" }] });
assert.match(footer, /govuk-footer__inline-list/);
assert.match(footer, /href="\/support">&lt;Support&gt;<\/a>/);
assert.doesNotMatch(footer, /copyright|licence/);
assert.throws(() => render("footer", "dfeFooter", { links: [{ href: "javascript:alert(1)", text: "Bad" }] }));
assert.throws(() => render("footer", "dfeFooter", { links: "not an array" }));

const pageHeader = render("page-header", "dfePageHeader", {
  title: "<Page title>", description: "<Introduction>", id: 'overview" onclick="bad', isDocumentation: true
});
assert.match(pageHeader, /class="dfe-page-header dfe-page-header--documentation"/);
assert.match(pageHeader, /id="overview&quot; onclick=&quot;bad"/);
assert.match(pageHeader, /<h1 class="dfe-page-header__title">&lt;Page title&gt;<\/h1>/);
assert.match(pageHeader, /&lt;Introduction&gt;/);
assert.throws(() => render("page-header", "dfePageHeader", {}));
assert.throws(() => render("page-header", "dfePageHeader", { title: "Title", isDocumentation: "false" }));
assert.doesNotMatch(render("page-header", "dfePageHeader", { title: "Title" }), /--documentation|__description| id=/);
for (const [component, macro] of [["footer", "dfeFooter"], ["page-header", "dfePageHeader"]]) {
  const html = environment.renderString(
    `{% from "components/${component}/macro.njk" import ${macro} %}{% call ${macro}({title: "Title"}) %}<nav aria-label="Breadcrumb">Home</nav>{% endcall %}`
  );
  assert.match(html, /<nav aria-label="Breadcrumb">Home<\/nav>/);
}
