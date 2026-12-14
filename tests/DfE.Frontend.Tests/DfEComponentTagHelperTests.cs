using DfE.Frontend3.TagHelpers;
using Microsoft.AspNetCore.Razor.TagHelpers;

namespace DfE.Frontend.Tests;

public sealed class DfEComponentTagHelperTests
{
    private const string Attack = "\"><script>alert(1)</script>";

    private static async Task<(string Html, TagHelperOutput Output)> RenderAsync(TagHelper helper, string body = "<li>Body</li>")
    {
        var context = new TagHelperContext(new TagHelperAttributeList(), new Dictionary<object, object>(), "component");
        helper.Init(context);
        var output = new TagHelperOutput("dfe-component", new TagHelperAttributeList(),
            (_, _) => Task.FromResult<TagHelperContent>(new DefaultTagHelperContent().SetHtmlContent(body)));
        await helper.ProcessAsync(context, output);
        using var writer = new StringWriter();
        output.Content.WriteTo(writer, System.Text.Encodings.Web.HtmlEncoder.Default);
        return (writer.ToString(), output);
    }

    public static TheoryData<string, Func<TagHelper>, string> AllComponents => new()
    {
        { "back-to-top", () => new DfEBackToTopTagHelper(), "Back to top" },
        { "badge", () => new DfEBadgeTagHelper { Text = "New", Variant = "green" }, "New" },
        { "card", () => new DfECardTagHelper { Title = "Card", Href = "/card" }, "<h3 class=\"dfe-card__title\"><a class=\"govuk-link\" href=\"/card\">Card</a></h3><li>Body</li>" },
        { "card-grid", () => new DfECardGridTagHelper(), "<li>Body</li>" },
        { "chips", () => new DfEChipTagHelper { Text = "Security", Selected = true, RemoveHref = "/standards" }, "aria-label=\"Remove Security\"" },
        { "chip-group", () => new DfEChipGroupTagHelper { Label = "Selected filters" }, "<li>Body</li>" },
        { "download", () => new DfEDownloadTagHelper { Href = "/a.pdf", Text = "Guide", FileType = "PDF", FileSize = "2 MB" }, " (PDF, 2 MB)" },
        { "downloads", () => new DfEDownloadsTagHelper(), "<h2 class=\"govuk-heading-m\">Documents</h2><ul class=\"govuk-list\"><li>Body</li></ul>" },
        { "hero", () => new DfEHeroTagHelper { Title = "Hero", Description = "Intro" }, "<h2 class=\"dfe-hero__title\">Hero</h2><p class=\"dfe-hero__description\">Intro</p><li>Body</li>" },
        { "context-menu", () => new DfEContextMenuTagHelper(), "dfe-context-menu__list" },
        { "side-navigation", () => new DfESideNavigationTagHelper { Label = "Section" }, "<ul class=\"dfe-side-navigation__list\"><li>Body</li></ul>" },
        { "modal", () => new DfEModalTagHelper { Id = "m1", Title = "Confirm" }, "<h2 class=\"dfe-modal__title\" id=\"m1-title\">Confirm</h2>" },
        { "context-blade", () => new DfEContextBladeTagHelper { Id = "b1", Title = "Details" }, "id=\"b1-title\">Details</h2>" },
        { "stat-card", () => new DfEStatCardTagHelper { Title = "Users", Value = "12", Description = "Active" }, "<p class=\"dfe-stat-card__value\">12</p><p class=\"dfe-stat-card__description\">Active</p>" },
        { "sub-navigation", () => new DfESubNavigationTagHelper { Label = "Pages" }, "<ul class=\"dfe-sub-navigation__list\">" },
        { "filter", () => new DfEFilterTagHelper { Id = "f1", Label = "Filter", Action = "/search" }, "<form action=\"/search\" class=\"dfe-filter__content\" method=\"get\"><li>Body</li><div class=\"dfe-filter__actions\"><button class=\"govuk-button\" type=\"submit\">Apply filters</button></div></form>" },
        { "table", () => new DfETableTagHelper { Id = "t1", Caption = "People" }, "<table class=\"govuk-table\"><caption class=\"govuk-table__caption\">People</caption><li>Body</li></table>" },
        { "timeline", () => new DfETimelineTagHelper { Label = "History" }, "<li>Body</li>" },
        { "stepper", () => new DfEStepperTagHelper { Label = "Steps" }, "dfe-stepper__list" },
        { "progress", () => new DfEProgressTagHelper { Id = "p1", Label = "Done", Value = 25, Max = 50 }, "<progress class=\"dfe-progress__bar\" id=\"p1\" max=\"50\" value=\"25\">25 of 50</progress>" },
        { "toggle-switch", () => new DfEToggleSwitchTagHelper { Id = "s1", Name = "alerts", Label = "Alerts", Checked = true }, "role=\"switch\"" },
        { "user-picker", () => new DfEUserPickerTagHelper { Id = "u1", Name = "user", Label = "User", Required = true }, "<option value=\"\">Choose a user</option><li>Body</li>" },
        { "autocomplete", () => new DfEAutocompleteTagHelper { Id = "a1", Name = "pick", Label = "Pick" }, "<option value=\"\">Choose an option</option>" },
        { "intervention", () => new DfEInterventionTagHelper { Title = "Try this", Description = "Suggestion" }, "<h2 class=\"dfe-intervention__title\">Try this</h2>" },
        { "option-select", () => new DfEOptionSelectTagHelper { Id = "o1", Label = "Topics" }, "<legend class=\"govuk-visually-hidden\">Topics</legend><li>Body</li></fieldset>" },
        { "print", () => new DfEPrintTagHelper(), "<span aria-hidden=\"true\" class=\"material-symbols-outlined\">print</span>Print this page" },
        { "reorderable-list", () => new DfEReorderableListTagHelper { Id = "r1", Label = "Tasks" }, "<li>Body</li>" },
        { "toolbar", () => new DfEToolbarTagHelper { Label = "Admin" }, "<li>Body</li>" }
    };

    [Theory]
    [MemberData(nameof(AllComponents))]
    public async Task EveryComponentRendersExpectedMarkup(string name, Func<TagHelper> create, string expected)
    {
        var (html, output) = await RenderAsync(create());

        Assert.False(string.IsNullOrEmpty(output.TagName), name);
        Assert.Contains(expected, html, StringComparison.Ordinal);
    }

    [Fact]
    public async Task FilterHasAPermanentEncodedHeadingAndBottomNativeActions()
    {
        var (html, output) = await RenderAsync(new DfEFilterTagHelper
        {
            Id = "filters", Label = Attack, Action = "/standards", ClearHref = "/standards?sort=date&view=list"
        }, "<div class=\"dfe-filter__selected\">Selected chips</div><details class=\"dfe-option-select\"><summary>Categories</summary></details>");
        Assert.Equal("section", output.TagName);
        Assert.Equal("filters-heading", output.Attributes["aria-labelledby"].Value);
        Assert.False(output.Attributes.ContainsName("open"));
        Assert.Contains("id=\"filters-heading\"", html);
        Assert.Contains("&quot;&gt;&lt;script&gt;", html);
        Assert.DoesNotContain("<script>", html);
        Assert.Contains("href=\"/standards?sort=date&amp;view=list\">Clear all</a>", html);
        Assert.True(html.IndexOf("dfe-option-select", StringComparison.Ordinal) < html.IndexOf("dfe-filter__actions", StringComparison.Ordinal));
        var (withoutClear, _) = await RenderAsync(new DfEFilterTagHelper { Id = "f", Label = "Filters", Action = "/standards" });
        Assert.DoesNotContain("Clear all", withoutClear);
    }

    [Fact]
    public async Task HeroWrapsItsContentAndEncodesAnEyebrowBeforeTheMainHeading()
    {
        var (html, output) = await RenderAsync(new DfEHeroTagHelper
        {
            Title = "Service introduction", Eyebrow = Attack, Description = "Guidance", HeadingLevel = 1
        }, "<a class=\"govuk-link dfe-hero__action\" href=\"/start\">Get started</a>");
        Assert.Equal("header", output.TagName);
        Assert.Contains("<div class=\"dfe-hero__inner\">", html);
        Assert.Contains("<h1 class=\"dfe-hero__title\">Service introduction</h1>", html);
        Assert.Contains("<p class=\"dfe-hero__eyebrow\">&quot;&gt;&lt;script&gt;", html);
        Assert.DoesNotContain("<script>", html);
        Assert.True(html.IndexOf("dfe-hero__eyebrow", StringComparison.Ordinal) < html.IndexOf("<h1", StringComparison.Ordinal));
        Assert.Contains("<a class=\"govuk-link dfe-hero__action\" href=\"/start\">Get started</a></div>", html);
        var (withoutEyebrow, _) = await RenderAsync(new DfEHeroTagHelper { Title = "Service", Eyebrow = " " });
        Assert.DoesNotContain("dfe-hero__eyebrow", withoutEyebrow);
    }

    [Fact]
    public async Task BackToTopSupportsAnOptionalFixedPillWithAnEncodedLabel()
    {
        var (html, output) = await RenderAsync(new DfEBackToTopTagHelper());
        Assert.Equal("govuk-link dfe-back-to-top", output.Attributes["class"].Value);
        Assert.DoesNotContain("<svg", html);
        (html, output) = await RenderAsync(new DfEBackToTopTagHelper { Fixed = true, Target = "#top", Text = Attack });
        Assert.Equal("govuk-link dfe-back-to-top dfe-back-to-top--fixed", output.Attributes["class"].Value);
        Assert.Equal("#top", output.Attributes["href"].Value);
        Assert.Contains("aria-hidden=\"true\"", html);
        Assert.Contains("focusable=\"false\"", html);
        Assert.Contains("&lt;script&gt;", html);
        Assert.DoesNotContain("<script>", html);
        Assert.False(output.Attributes.ContainsName("hidden"));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("grey")]
    [InlineData("blue")]
    [InlineData("green")]
    [InlineData("amber")]
    [InlineData("yellow")]
    [InlineData("red")]
    public async Task BadgeUsesItsOwnNonInteractiveMarkupAndEncodesText(string? variant)
    {
        var (html, output) = await RenderAsync(new DfEBadgeTagHelper { Text = Attack, Variant = variant });

        Assert.Equal("span", output.TagName);
        Assert.Equal("dfe-badge" + (variant is null ? "" : $" dfe-badge--{variant}"), output.Attributes["class"].Value);
        Assert.Contains("&lt;script&gt;", html);
        Assert.DoesNotContain("<script>", html);
        Assert.False(output.Attributes.ContainsName("tabindex"));
        Assert.False(output.Attributes.ContainsName("role"));
    }

    [Fact]
    public async Task ChipsEncodeValuesAndUseIndependentNativeRemovalLinks()
    {
        var (html, output) = await RenderAsync(new DfEChipTagHelper
        {
            Text = Attack, Selected = true, RemoveText = "Remove", RemoveHref = "/standards?category=data&category=security",
            ImageSrc = "/image.svg", ImageAlt = ""
        }, "<svg aria-hidden=\"true\"></svg>");

        Assert.Equal("span", output.TagName);
        Assert.Equal("dfe-chip dfe-chip--selected dfe-chip--removable", output.Attributes["class"].Value);
        Assert.Contains("aria-label=\"Remove &quot;&gt;&lt;script&gt;", html);
        Assert.Contains("href=\"/standards?category=data&amp;category=security\"", html);
        Assert.Contains("class=\"dfe-chip__image\"", html);
        Assert.Contains("alt=\"\"", html);
        Assert.Contains("class=\"dfe-chip__text\"", html);
        Assert.Contains("<svg aria-hidden=\"true\"></svg>", html);
        Assert.DoesNotContain("<script>", html);
        Assert.False(output.Attributes.ContainsName("role"));
        Assert.False(output.Attributes.ContainsName("tabindex"));

        (html, output) = await RenderAsync(new DfEChipTagHelper { Text = "Browse", Href = "/standards" }, "");
        Assert.Equal("a", output.TagName);
        Assert.Equal("/standards", output.Attributes["href"].Value);
        Assert.DoesNotContain("dfe-chip__remove", html);
    }

    [Fact]
    public async Task ChipGroupsHaveAnAccessibleListNameAndPreserveTheirChildren()
    {
        var body = "<li>First</li><li>Second</li>";
        var (html, output) = await RenderAsync(new DfEChipGroupTagHelper { Label = "Selected categories" }, body);
        Assert.Equal("ul", output.TagName);
        Assert.Equal("list", output.Attributes["role"].Value);
        Assert.Equal("Selected categories", output.Attributes["aria-label"].Value);
        Assert.Equal(body, html);
    }

    [Theory]
    [InlineData("standard", "dfe-chip dfe-chip--selected dfe-chip--removable")]
    [InlineData("large", "dfe-chip dfe-chip--large dfe-chip--selected dfe-chip--removable")]
    public async Task ChipSizesApplyToRemovableSelectedChips(string size, string css)
    {
        var (html, output) = await RenderAsync(new DfEChipTagHelper
        {
            Text = "Security", Size = size, Selected = true, RemoveHref = "/standards"
        }, "");
        Assert.Equal(css, output.Attributes["class"].Value);
        Assert.Contains("aria-label=\"Remove Security\"", html);
    }

    [Theory]
    [InlineData("small")]
    [InlineData("medium")]
    [InlineData("")]
    public async Task ChipSizesRejectUnsupportedValues(string size)
    {
        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            RenderAsync(new DfEChipTagHelper { Text = "Security", Size = size }, ""));
    }

    [Fact]
    public async Task CardComposesEncodedSectionsAndAnImageWithANativeFullLink()
    {
        var body = "<p>Body</p><div class=\"dfe-card__actions\"><button type=\"button\">Action</button></div>";
        var (html, output) = await RenderAsync(new DfECardTagHelper
        {
            Title = Attack, Href = "/card", FullLink = true, HeadingLevel = 2,
            Header = Attack, Footer = Attack, ImageSrc = "/image.svg?x=\"", ImageAlt = Attack
        }, body);

        Assert.Equal("article", output.TagName);
        Assert.Equal("dfe-card dfe-card--linked", output.Attributes["class"].Value);
        Assert.Contains("<h2 class=\"dfe-card__title\"><a class=\"govuk-link dfe-card__link\" href=\"/card\">", html);
        Assert.Contains("src=\"/image.svg?x=&quot;\"", html);
        Assert.Contains("alt=\"&quot;&gt;&lt;script&gt;", html);
        Assert.DoesNotContain("<script>", html);
        Assert.Contains(body, html);
        Assert.True(html.IndexOf("dfe-card__header", StringComparison.Ordinal) < html.IndexOf("dfe-card__image", StringComparison.Ordinal));
        Assert.True(html.IndexOf("dfe-card__image", StringComparison.Ordinal) < html.IndexOf("dfe-card__body", StringComparison.Ordinal));
        Assert.True(html.IndexOf("dfe-card__body", StringComparison.Ordinal) < html.IndexOf("dfe-card__footer", StringComparison.Ordinal));
        Assert.False(output.Attributes.ContainsName("tabindex"));
        Assert.False(output.Attributes.ContainsName("role"));

        (html, _) = await RenderAsync(new DfECardTagHelper { Title = "Image", ImageSrc = "/image.svg", ImageAlt = "" });
        Assert.Contains("alt=\"\"", html);
    }

    [Fact]
    public async Task CardGridPreservesItsOrderedCardChildren()
    {
        var body = "<article class=\"dfe-card\">First</article><article class=\"dfe-card\">Second</article>";
        var (html, output) = await RenderAsync(new DfECardGridTagHelper(), body);

        Assert.Equal("div", output.TagName);
        Assert.Equal("dfe-card-grid", output.Attributes["class"].Value);
        Assert.Equal(body, html);
        Assert.False(output.Attributes.ContainsName("role"));
    }

    [Fact]
    public async Task SubNavigationUsesPageNavigationPresentationWithOptionalStickiness()
    {
        var body = "<li><a href=\"/page\" aria-current=\"page\">Page</a></li>";
        var (html, output) = await RenderAsync(new DfESubNavigationTagHelper { Label = "Pages" }, body);
        Assert.Equal("dfe-sub-navigation dfe-page-navigation dfe-page-navigation--static", output.Attributes["class"].Value);
        Assert.True(output.Attributes.ContainsName("data-dfe-sub-navigation"));
        Assert.Contains(body, html);
        (_, output) = await RenderAsync(new DfESubNavigationTagHelper { Label = "Pages", Sticky = true }, body);
        Assert.Equal("dfe-sub-navigation dfe-page-navigation", output.Attributes["class"].Value);
    }

    [Fact]
    public async Task DialogRendersOpenWithLabelAndWithoutAriaModal()
    {
        var (_, output) = await RenderAsync(new DfEModalTagHelper { Id = "m1", Title = "Confirm" });

        Assert.Equal("dialog", output.TagName);
        Assert.Equal("m1-title", output.Attributes["aria-labelledby"].Value);
        Assert.Equal("dfe-dialog dfe-modal dfe-modal--middle dfe-modal--medium", output.Attributes["class"].Value);
        Assert.True(output.Attributes.ContainsName("open"));
        Assert.True(output.Attributes.ContainsName("data-dfe-dialog"));
        Assert.False(output.Attributes.ContainsName("aria-modal"));
    }

    [Fact]
    public async Task ModalRendersCustomFooterOutsideItsBodyWithAnAccessibleCloseIcon()
    {
        var helper = new DfEModalTagHelper { Id = "edit", Title = Attack, Position = "bottom", Size = "large" };
        var context = new TagHelperContext(new TagHelperAttributeList(), new Dictionary<object, object>(), "modal");
        helper.Init(context);
        var output = new TagHelperOutput("dfe-modal", new TagHelperAttributeList(), async (_, _) =>
        {
            var footer = new DfEModalFooterTagHelper();
            var footerOutput = new TagHelperOutput("dfe-modal-footer", new TagHelperAttributeList(),
                (_, _) => Task.FromResult<TagHelperContent>(new DefaultTagHelperContent().SetHtmlContent("<button type=\"submit\" form=\"edit-form\">Save</button>")));
            await footer.ProcessAsync(context, footerOutput);
            Assert.True(footerOutput.IsContentModified);
            Assert.Null(footerOutput.TagName);
            return new DefaultTagHelperContent().SetHtmlContent("<form id=\"edit-form\"></form>");
        });
        await helper.ProcessAsync(context, output);
        using var writer = new StringWriter();
        output.Content.WriteTo(writer, System.Text.Encodings.Web.HtmlEncoder.Default);
        var html = writer.ToString();
        Assert.Equal("dfe-dialog dfe-modal dfe-modal--bottom dfe-modal--large", output.Attributes["class"].Value);
        Assert.Contains("aria-label=\"Close modal\"", html);
        Assert.Contains("aria-hidden=\"true\"", html);
        Assert.Contains("&lt;script&gt;", html);
        Assert.DoesNotContain("<script>", html);
        Assert.Contains("<div class=\"dfe-dialog__body\"><form id=\"edit-form\"></form></div><div class=\"dfe-modal__footer\"><button type=\"submit\" form=\"edit-form\">Save</button></div>", html);
        Assert.DoesNotContain(">Close</button>", html);
    }

    [Fact]
    public async Task ModalRejectsDuplicateOrUnownedFooters()
    {
        var helper = new DfEModalTagHelper { Id = "m", Title = "Title" };
        var context = new TagHelperContext(new TagHelperAttributeList(), new Dictionary<object, object>(), "modal");
        helper.Init(context);
        var footer = new DfEModalFooterTagHelper();
        TagHelperOutput FooterOutput() => new("dfe-modal-footer", new TagHelperAttributeList(),
            (_, _) => Task.FromResult<TagHelperContent>(new DefaultTagHelperContent().SetContent("Actions")));
        await footer.ProcessAsync(context, FooterOutput());
        await Assert.ThrowsAsync<InvalidOperationException>(() => footer.ProcessAsync(context, FooterOutput()));
        var orphan = new TagHelperContext(new TagHelperAttributeList(), new Dictionary<object, object>(), "orphan");
        await Assert.ThrowsAsync<InvalidOperationException>(() => footer.ProcessAsync(orphan, FooterOutput()));
    }

    [Fact]
    public async Task ParametersAreEncodedAndOnlyBodyIsTrusted()
    {
        var (html, output) = await RenderAsync(new DfECardTagHelper { Title = Attack, Href = "/card?x=\"" });
        Assert.Contains("&lt;script&gt;", html, StringComparison.Ordinal);
        Assert.DoesNotContain("<script>", html, StringComparison.Ordinal);
        Assert.Contains("href=\"/card?x=&quot;\"", html, StringComparison.Ordinal);
        Assert.Equal("article", output.TagName);

        (html, _) = await RenderAsync(new DfEStatCardTagHelper { Title = "T", Value = Attack });
        Assert.DoesNotContain("<script>", html, StringComparison.Ordinal);

        (_, output) = await RenderAsync(new DfEToolbarTagHelper { Label = Attack });
        using var writer = new StringWriter();
        output.Attributes.First(a => a.Name == "aria-label").WriteTo(writer, System.Text.Encodings.Web.HtmlEncoder.Default);
        Assert.DoesNotContain("<script>", writer.ToString(), StringComparison.Ordinal);
    }

    [Fact]
    public async Task SelectAndTableOutputKeepNativeSemantics()
    {
        var (html, output) = await RenderAsync(new DfEUserPickerTagHelper { Id = "u1", Name = "user", Label = "User", Required = true }, "<option value=\"1\">Ann</option>");
        Assert.Contains("<label class=\"govuk-label\" for=\"u1\">User</label>", html, StringComparison.Ordinal);
        Assert.Contains("<select class=\"govuk-select\" data-dfe-autocomplete=\"\" data-dfe-user-picker=\"\" id=\"u1\" name=\"user\" required=\"required\">", html, StringComparison.Ordinal);
        Assert.Equal("govuk-form-group", output.Attributes["class"].Value);

        (_, output) = await RenderAsync(new DfETableTagHelper { Id = "t1", Caption = "People", Sortable = true, UseDataTables = true });
        Assert.Equal("false", output.Attributes["data-dfe-searchable"].Value);
        Assert.Equal("true", output.Attributes["data-dfe-sortable"].Value);
        Assert.True(output.Attributes.ContainsName("data-dfe-datatable"));

        (_, output) = await RenderAsync(new DfEOptionSelectTagHelper { Id = "o1", Label = "Topics" });
        Assert.Equal("true", output.Attributes["data-dfe-searchable"].Value);
        Assert.True(output.Attributes.ContainsName("open"));
        (_, output) = await RenderAsync(new DfEToolbarTagHelper { Label = "Admin" });
        Assert.Equal("group", output.Attributes["role"].Value);
        (_, output) = await RenderAsync(new DfEInterventionTagHelper { Title = "Try" });
        Assert.True(output.Attributes.ContainsName("data-dfe-intervention"));
        Assert.False(output.Attributes.ContainsName("data-dfe-intervention-focus"));
        (_, output) = await RenderAsync(new DfEInterventionTagHelper { Title = "Try", FocusTarget = "usage" });
        Assert.Equal("usage", output.Attributes["data-dfe-intervention-focus"].Value);
    }

    [Fact]
    public async Task ProgressVariantsKeepNativeStateAndEncodeCustomDescriptions()
    {
        var (html, output) = await RenderAsync(new DfEProgressTagHelper
        {
            Id = "review", Label = Attack, Value = 1, Max = 8, Colour = "green", Size = "large",
            Animated = true, ShowPercentage = true
        });
        Assert.Equal("dfe-progress dfe-progress--green dfe-progress--large dfe-progress--striped dfe-progress--animated",
            output.Attributes["class"].Value);
        Assert.Contains("aria-valuetext=\"13%\"", html);
        Assert.Contains("max=\"8\" value=\"1\"", html);
        Assert.Contains("for=\"review\"", html);
        Assert.Contains("id=\"review\"", html);
        Assert.Contains("class=\"dfe-progress__text\">13%</span>", html);
        Assert.Contains("&lt;script&gt;", html);
        Assert.DoesNotContain("<script>", html);
        Assert.DoesNotContain("style=", html);
        Assert.DoesNotContain("role=", html);
        (html, _) = await RenderAsync(new DfEProgressTagHelper { Id = "review", Label = "Review", Text = Attack });
        Assert.Contains("aria-valuetext=\"&quot;&gt;&lt;script&gt;", html);
        Assert.DoesNotContain("<script>", html);
    }

    [Fact]
    public async Task IndeterminateProgressOmitsTheValueAndPreservesTheLabel()
    {
        var (html, output) = await RenderAsync(new DfEProgressTagHelper
        {
            Id = "upload", Label = "Document upload", Indeterminate = true, Colour = "yellow", Size = "small"
        });
        Assert.Equal("dfe-progress dfe-progress--yellow dfe-progress--small", output.Attributes["class"].Value);
        Assert.Contains("aria-valuetext=\"In progress\"", html);
        Assert.Contains("for=\"upload\"", html);
        Assert.DoesNotContain(" value=", html);
        Assert.Contains("class=\"dfe-progress__text\">In progress</span>", html);
        Assert.False(output.Attributes.ContainsName("tabindex"));
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task ContextMenuRendersNativeTextOrIconButtonsAndUsableFallbackActions(bool icon)
    {
        var (html, output) = await RenderAsync(new DfEContextMenuTagHelper { Label = Attack, Icon = icon });
        Assert.Equal("div", output.TagName);
        Assert.Equal("dfe-context-menu" + (icon ? " dfe-context-menu--icon" : ""), output.Attributes["class"].Value);
        Assert.Contains("<button ", html);
        Assert.Contains("type=\"button\"", html);
        Assert.Contains("disabled=\"disabled\"", html);
        Assert.Contains("role=\"list\"", html);
        Assert.Contains("&lt;script&gt;", html);
        Assert.DoesNotContain("<script>", html);
        Assert.DoesNotContain(" hidden", html);
        Assert.DoesNotContain("role=\"menu\"", html);
        if (icon)
        {
            Assert.Contains("aria-hidden=\"true\"", html);
            Assert.Contains(">more_vert</span>", html);
            Assert.Contains("govuk-visually-hidden", html);
        }
        else Assert.DoesNotContain("more_vert", html);
    }

    [Theory]
    [InlineData("complete", "Complete")]
    [InlineData("current", "In progress")]
    [InlineData("pending", "Not started")]
    [InlineData("error", "Needs attention")]
    public async Task StepperStepsEncodeContentAndExposeCurrentState(string status, string expectedText)
    {
        var (html, output) = await RenderAsync(new DfEStepTagHelper
        {
            Title = Attack, Status = status, Description = Attack, Href = "#overview"
        }, "<p>Trusted help</p>");
        Assert.Equal("li", output.TagName);
        Assert.Equal("dfe-stepper__item dfe-stepper__item--" + status, output.Attributes["class"].Value);
        Assert.Equal(status == "current", output.Attributes.ContainsName("aria-current"));
        if (status == "current") Assert.Equal("step", output.Attributes["aria-current"].Value);
        Assert.Contains("aria-hidden=\"true\"", html);
        Assert.Contains("href=\"#overview\"", html);
        Assert.Contains(expectedText, html);
        Assert.Contains("&lt;script&gt;", html);
        Assert.DoesNotContain("<script>", html);
        Assert.Contains("<p>Trusted help</p>", html);
        Assert.DoesNotContain("tabindex", html);
    }

    [Fact]
    public async Task StepperUsesALabelledOrderedListAndOptionalHorizontalLayout()
    {
        var (html, output) = await RenderAsync(new DfEStepperTagHelper { Label = Attack, Horizontal = true });
        Assert.Equal("dfe-stepper dfe-stepper--horizontal", output.Attributes["class"].Value);
        Assert.Contains("<ol ", html);
        Assert.Contains("role=\"list\"", html);
        Assert.Contains("aria-label=\"&quot;&gt;&lt;script&gt;", html);
        Assert.DoesNotContain("<script>", html);
        (html, _) = await RenderAsync(new DfEStepTagHelper { Title = "Plan", StatusText = Attack }, "");
        Assert.DoesNotContain("<a ", html);
        Assert.Contains("&lt;script&gt;", html);
    }

    public static TheoryData<Func<TagHelper>> InvalidComponents => new()
    {
        () => new DfEBadgeTagHelper { Text = "x", Variant = "purple" },
        () => new DfEBadgeTagHelper(),
        () => new DfEChipTagHelper(),
        () => new DfEChipTagHelper { Text = "x", Href = "/standards", RemoveHref = "/standards" },
        () => new DfEChipTagHelper { Text = "x", RemoveHref = "javascript:alert(1)" },
        () => new DfEChipTagHelper { Text = "x", Href = "//example.test" },
        () => new DfEChipTagHelper { Text = "x", ImageSrc = "/image.svg" },
        () => new DfEChipTagHelper { Text = "x", RemoveHref = "/standards", RemoveText = "" },
        () => new DfEChipGroupTagHelper(),
        () => new DfECardTagHelper { Title = "x", HeadingLevel = 1 },
        () => new DfECardTagHelper { Title = "x", Href = "javascript:alert(1)" },
        () => new DfECardTagHelper { Title = "x", Href = "//example.test" },
        () => new DfECardTagHelper { Title = "x", FullLink = true },
        () => new DfECardTagHelper { Title = "x", ImageSrc = "/image.svg" },
        () => new DfECardTagHelper { Title = "x", ImageAlt = "" },
        () => new DfECardTagHelper { Title = "x", ImageSrc = "javascript:alert(1)", ImageAlt = "" },
        () => new DfECardTagHelper { Title = "x", Header = " " },
        () => new DfECardTagHelper { Title = "x", Footer = "" },
        () => new DfEHeroTagHelper { Title = "x", HeadingLevel = 7 },
        () => new DfEDownloadTagHelper { Text = "x", Href = "/a b" },
        () => new DfEDownloadTagHelper { Text = "x", Href = "/a\\b" },
        () => new DfEBackToTopTagHelper { Target = "javascript:alert(1)" },
        () => new DfEModalTagHelper { Id = "1bad", Title = "x" },
        () => new DfEModalTagHelper { Id = "ok", Title = " " },
        () => new DfEModalTagHelper { Id = "ok", Title = "Title", Position = "left" },
        () => new DfEModalTagHelper { Id = "ok", Title = "Title", Size = "wide" },
        () => new DfEFilterTagHelper { Id = "f", Label = "x", Action = "/s", Method = "post" },
        () => new DfEFilterTagHelper { Id = "f", Label = "x", Action = "javascript:alert(1)" },
        () => new DfEFilterTagHelper { Id = "f", Label = "x", Action = "/s", ClearHref = "javascript:alert(1)" },
        () => new DfEFilterTagHelper { Id = "f", Label = "x", Action = "/s", ClearHref = "//example.test" },
        () => new DfEFilterTagHelper { Id = "f", Label = "x", Action = "/s", ClearHref = "" },
        () => new DfETableTagHelper { Id = "t" },
        () => new DfEProgressTagHelper { Id = "p", Label = "x", Value = 11, Max = 10 },
        () => new DfEProgressTagHelper { Id = "p", Label = "x", Value = double.NaN },
        () => new DfEProgressTagHelper { Id = "p", Label = "x", Max = 0 },
        () => new DfEProgressTagHelper { Id = "p", Label = "x", Colour = "" },
        () => new DfEProgressTagHelper { Id = "p", Label = "x", Colour = "brown" },
        () => new DfEProgressTagHelper { Id = "p", Label = "x", Size = "tiny" },
        () => new DfEProgressTagHelper { Id = "p", Label = "x", Text = " " },
        () => new DfEProgressTagHelper { Id = "p", Label = "x", Indeterminate = true, Value = 1 },
        () => new DfEProgressTagHelper { Id = "p", Label = "x", Indeterminate = true, ShowPercentage = true },
        () => new DfEToggleSwitchTagHelper { Id = "s", Name = "bad name", Label = "x" },
        () => new DfEAutocompleteTagHelper { Id = "a", Name = "n" },
        () => new DfEReorderableListTagHelper { Id = "r", Label = "x", OrderName = "a b" },
        () => new DfEInterventionTagHelper { Title = "x", FocusTarget = "bad id" },
        () => new DfEToolbarTagHelper(),
        () => new DfEStepperTagHelper(),
        () => new DfEContextMenuTagHelper { Label = "" },
        () => new DfEStepTagHelper(),
        () => new DfEStepTagHelper { Title = "Step", Status = "active" },
        () => new DfEStepTagHelper { Title = "Step", StatusText = "" },
        () => new DfEStepTagHelper { Title = "Step", Description = " " },
        () => new DfEStepTagHelper { Title = "Step", Href = "javascript:alert(1)" }
    };

    [Theory]
    [MemberData(nameof(InvalidComponents))]
    public async Task InvalidOptionsFailExplicitly(Func<TagHelper> create) =>
        await Assert.ThrowsAsync<InvalidOperationException>(() => RenderAsync(create()));
}
