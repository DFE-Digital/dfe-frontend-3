using System.Xml.Linq;
using DfE.Frontend3.TagHelpers;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc.Rendering;
using Microsoft.AspNetCore.Razor.TagHelpers;
using Microsoft.Extensions.DependencyInjection;

namespace DfE.Frontend.Tests;

public sealed class DfEHeaderTagHelperTests
{
    [Fact]
    public void HeaderUsesGovukMarkupAndRendersEncodedServiceNameInSeparateNavigation()
    {
        var helper = new DfEHeaderTagHelper
        {
            ServiceName = "<script>alert(1)</script>"
        };
        var output = CreateOutput();

        helper.Process(CreateContext(), output);

        var html = output.Content.GetContent();
        Assert.Equal("header", output.TagName);
        Assert.Contains("govuk-header", output.Attributes["class"].Value?.ToString());
        Assert.Contains("govuk-width-container", html);
        Assert.Contains("govuk-header__homepage-link", html);
        Assert.Contains("dfe-logo-link", html);
        Assert.Contains("govuk-header__logotype", html);
        Assert.DoesNotContain("govuk-header__service-name", html);
        Assert.DoesNotContain("<script>", html);
        Assert.Contains("/_content/DfE.Frontend3/assets/dfe-logo-white.png", html);
        Assert.DoesNotContain("</img>", html);

        var navigation = output.PostElement.GetContent();
        Assert.Contains("govuk-service-navigation__service-name", navigation);
        Assert.Contains("&lt;script&gt;", navigation);
        Assert.DoesNotContain("<script>", navigation);
    }

    [Fact]
    public void HeaderWithoutServiceNameDoesNotAddServiceNavigation()
    {
        var helper = new DfEHeaderTagHelper();
        var output = CreateOutput();

        helper.Process(CreateContext(), output);

        Assert.Empty(output.PostElement.GetContent());
        Assert.DoesNotContain("role=\"search\"", output.Content.GetContent());
    }

    [Fact]
    public void HeaderRejectsNonHttpAbsoluteUrls()
    {
        var helper = new DfEHeaderTagHelper { HomeUrl = "javascript:alert(1)" };

        Assert.Throws<ArgumentException>(() => helper.Process(CreateContext(), CreateOutput()));
    }

    [Fact]
    public void HeaderSearchEncodesTheQueryAndSupportsSelfClosingUsage()
    {
        var helper = new DfEHeaderTagHelper
        {
            SearchAction = "/search",
            SearchQuery = "\"><script>alert(1)</script>"
        };
        var output = CreateOutput();
        output.TagMode = TagMode.SelfClosing;

        helper.Process(CreateContext(), output);

        var html = output.Content.GetContent();
        Assert.Equal(TagMode.StartTagAndEndTag, output.TagMode);
        Assert.Contains("role=\"search\"", html);
        Assert.Contains("aria-label=\"Search this service\"", html);
        Assert.Contains("action=\"/search\"", html);
        Assert.Contains("method=\"get\"", html);
        Assert.Contains("name=\"q\"", html);
        Assert.Contains("&lt;script&gt;", html);
        Assert.DoesNotContain("<script>", html);
    }

    [Fact]
    public void HeaderRejectsUnsafeSearchActions()
    {
        var helper = new DfEHeaderTagHelper { SearchAction = "javascript:alert(1)" };

        Assert.Throws<ArgumentException>(() => helper.Process(CreateContext(), CreateOutput()));
    }

    [Fact]
    public void HeaderSearchSuggestionsAreOptInAndKeepTheGetForm()
    {
        var helper = new DfEHeaderTagHelper { SearchAction = "/search", SearchSuggestionsUrl = "/search/suggestions" };
        var output = CreateOutput();
        helper.Process(CreateContext(), output);
        Assert.Contains("data-dfe-search-suggestions=\"/search/suggestions\"", output.Content.GetContent());
        Assert.Contains("method=\"get\"", output.Content.GetContent());
        Assert.DoesNotContain("role=\"combobox\"", output.Content.GetContent());

        helper.SearchSuggestionsUrl = null;
        output = CreateOutput();
        helper.Process(CreateContext(), output);
        Assert.DoesNotContain("data-dfe-search-suggestions", output.Content.GetContent());
    }

    [Theory]
    [InlineData("https://other.test/search")]
    [InlineData("//other.test/search")]
    [InlineData("/\\other.test/search")]
    [InlineData("/search\n/suggestions")]
    [InlineData("/search/suggestions#fragment")]
    [InlineData("")]
    public void HeaderRejectsInvalidSuggestionsEndpoints(string url)
    {
        var helper = new DfEHeaderTagHelper { SearchAction = "/search", SearchSuggestionsUrl = url };
        Assert.Throws<ArgumentException>(() => helper.Process(CreateContext(), CreateOutput()));
    }

    [Fact]
    public void HeaderSuggestionsRequireSearchToBeEnabled()
    {
        var helper = new DfEHeaderTagHelper { SearchSuggestionsUrl = "/search/suggestions" };
        Assert.Throws<InvalidOperationException>(() => helper.Process(CreateContext(), CreateOutput()));
    }

    [Fact]
    public void HeaderSearchUsesADecorativeIconAndAnAccessibleSubmitName()
    {
        var helper = new DfEHeaderTagHelper { SearchAction = "/search" };
        var output = CreateOutput();

        helper.Process(CreateContext(), output);

        var header = XElement.Parse(output.Content.GetContent());
        var input = Assert.Single(header.Descendants("input"));
        Assert.Equal("search", input.Attribute("enterkeyhint")?.Value);
        Assert.Equal("true", input.Attribute("spellcheck")?.Value);
        var button = Assert.Single(header.Descendants("button"));
        var accessibleName = Assert.Single(button.Elements("span"));
        var icon = Assert.Single(button.Elements(XName.Get("svg", "http://www.w3.org/2000/svg")));
        Assert.Equal("submit", button.Attribute("type")?.Value);
        Assert.Equal("Search", accessibleName.Value);
        Assert.Equal("govuk-visually-hidden", accessibleName.Attribute("class")?.Value);
        Assert.Equal("true", icon.Attribute("aria-hidden")?.Value);
        Assert.Equal("false", icon.Attribute("focusable")?.Value);
    }

    [Fact]
    public void SearchIconUsesANativeDisclosureAndKeepsTheLabelledGetForm()
    {
        var helper = new DfEHeaderTagHelper { SearchAction = "/search", SearchIcon = true };
        var output = CreateOutput();
        helper.Process(CreateContext(), output);
        var root = XElement.Parse(output.Content.GetContent());
        var disclosure = Assert.Single(root.Descendants("details"));
        Assert.Equal("dfe-header__search-toggle", disclosure.Attribute("class")?.Value);
        Assert.Equal("Search", Assert.Single(disclosure.Element("summary")!.Elements("span")).Value);
        Assert.Equal("get", Assert.Single(root.Descendants("form")).Attribute("method")?.Value);
        Assert.DoesNotContain("aria-expanded", output.Content.GetContent());
        Assert.Throws<InvalidOperationException>(() => new DfEHeaderTagHelper { SearchIcon = true }.Process(CreateContext(), CreateOutput()));
    }

    [Fact]
    public async Task MenuRequiresAuthoredContentAndCombinesWithSearchAndProfile()
    {
        var helper = new DfEHeaderTagHelper
        {
            ShowMenu = true, MenuLabel = "Browse", SearchAction = "/search",
            SearchIcon = true, ProfileUrl = "/account", ProfileText = "<Profile>"
        };
        var output = CreateOutput("<div class=\"dfe-mega-menu__group\"><h2>Guidance</h2><a href=\"/guide\">Guide</a></div>");
        await helper.ProcessAsync(CreateContext(), output);
        var html = output.Content.GetContent();
        Assert.Contains("aria-label=\"Browse links\"", html);
        Assert.Contains("dfe-mega-menu__group", html);
        Assert.Contains("&lt;Profile&gt;", html);
        Assert.Contains("dfe-header__search-toggle", html);
        Assert.DoesNotContain("role=\"menu\"", html);
        await Assert.ThrowsAsync<InvalidOperationException>(() => helper.ProcessAsync(CreateContext(), CreateOutput()));
    }

    [Fact]
    public async Task SignOutGeneratesATokenThatValidatesARealPostRequest()
    {
        var collection = new ServiceCollection();
        collection.AddLogging();
        collection.AddDataProtection().UseEphemeralDataProtectionProvider();
        collection.AddAntiforgery(options => options.FormFieldName = "csrf");
        using var provider = collection.BuildServiceProvider();
        var antiforgery = provider.GetRequiredService<IAntiforgery>();
        var context = new DefaultHttpContext { RequestServices = provider };
        var helper = new DfEHeaderTagHelper(antiforgery)
        {
            SignOutAction = "/account/signout", ProfileUrl = "/account",
            ViewContext = new ViewContext { HttpContext = context }
        };
        var output = CreateOutput();
        helper.Process(CreateContext(), output);
        var form = Assert.Single(XElement.Parse(output.Content.GetContent()).Descendants("form"));
        Assert.Equal("post", form.Attribute("method")?.Value);
        Assert.Equal("/account/signout", form.Attribute("action")?.Value);
        var token = Assert.Single(form.Elements("input"));
        Assert.Equal("csrf", token.Attribute("name")?.Value);
        var request = new DefaultHttpContext { RequestServices = provider };
        request.Request.Method = "POST";
        request.Request.ContentType = "application/x-www-form-urlencoded";
        request.Request.Headers.Cookie = context.Response.Headers.SetCookie.ToString().Split(';')[0];
        request.Request.Form = new FormCollection(new Dictionary<string, Microsoft.Extensions.Primitives.StringValues>
        {
            ["csrf"] = token.Attribute("value")!.Value
        });
        Assert.True(await antiforgery.IsRequestValidAsync(request));
        var invalid = new DefaultHttpContext { RequestServices = provider };
        invalid.Request.Method = "POST";
        invalid.Request.ContentType = "application/x-www-form-urlencoded";
        invalid.Request.Headers.Cookie = request.Request.Headers.Cookie;
        invalid.Request.Form = new FormCollection(new Dictionary<string, Microsoft.Extensions.Primitives.StringValues> { ["csrf"] = "invalid" });
        Assert.False(await antiforgery.IsRequestValidAsync(invalid));
    }

    [Theory]
    [InlineData("https://other.test/logout")]
    [InlineData("//other.test/logout")]
    [InlineData("/\\other.test/logout")]
    public void SignOutNeverSendsAnAntiforgeryTokenToAnotherOrigin(string action)
    {
        Assert.Throws<ArgumentException>(() => new DfEHeaderTagHelper { SignOutAction = action }.Process(CreateContext(), CreateOutput()));
    }

    [Fact]
    public void AuthenticationOptionsFailExplicitlyWhenIncompatibleOrUnprotected()
    {
        Assert.Throws<InvalidOperationException>(() => new DfEHeaderTagHelper
        {
            SignInUrl = "/login", SignOutAction = "/logout"
        }.Process(CreateContext(), CreateOutput()));
        Assert.Throws<InvalidOperationException>(() => new DfEHeaderTagHelper { SignOutAction = "/logout" }.Process(CreateContext(), CreateOutput()));
    }

    private static TagHelperContext CreateContext() =>
        new(new TagHelperAttributeList(), new Dictionary<object, object>(), "header-test");

    private static TagHelperOutput CreateOutput(string body = "") =>
        new("dfe-header", new TagHelperAttributeList(), (_, _) => Task.FromResult<TagHelperContent>(new DefaultTagHelperContent().SetHtmlContent(body)));
}
