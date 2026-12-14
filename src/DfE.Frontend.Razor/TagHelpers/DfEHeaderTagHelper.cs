using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Mvc.Rendering;
using Microsoft.AspNetCore.Mvc.ViewFeatures;
using Microsoft.AspNetCore.Razor.TagHelpers;

namespace DfE.Frontend3.TagHelpers;

[HtmlTargetElement("dfe-header")]
public sealed class DfEHeaderTagHelper(IAntiforgery? antiforgery = null) : TagHelper
{
    private const string DefaultLogoUrl = "/_content/DfE.Frontend3/assets/dfe-logo-white.png";

    [HtmlAttributeName("service-name")]
    public string? ServiceName { get; set; }

    [HtmlAttributeName("home-url")]
    public string HomeUrl { get; set; } = "/";

    [HtmlAttributeName("logo-url")]
    public string LogoUrl { get; set; } = DefaultLogoUrl;

    [HtmlAttributeName("search-action")]
    public string? SearchAction { get; set; }

    [HtmlAttributeName("search-suggestions-url")]
    public string? SearchSuggestionsUrl { get; set; }

    [HtmlAttributeName("search-query")]
    public string? SearchQuery { get; set; }

    [HtmlAttributeName("search-label")]
    public string SearchLabel { get; set; } = "Search this service";

    public bool SearchIcon { get; set; }

    public string? ProfileUrl { get; set; }

    public string ProfileText { get; set; } = "Your profile";

    public bool ShowMenu { get; set; }

    public string MenuLabel { get; set; } = "Menu";

    public string? SignInUrl { get; set; }

    public string? SignOutAction { get; set; }

    [HtmlAttributeNotBound, ViewContext]
    public ViewContext? ViewContext { get; set; }

    private const string SearchSvg = """
        <svg class="dfe-header-search__icon" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true" focusable="false">
          <circle cx="10" cy="10" r="6"></circle>
          <path d="m14.5 14.5 6.5 6.5"></path>
        </svg>
        """;

    public override void Process(TagHelperContext context, TagHelperOutput output) => Render(output, null);

    public override async Task ProcessAsync(TagHelperContext context, TagHelperOutput output) =>
        Render(output, ShowMenu ? await output.GetChildContentAsync() : null);

    private void Render(TagHelperOutput output, TagHelperContent? menuContent)
    {
        if ((SearchSuggestionsUrl is not null || SearchIcon) && SearchAction is null)
        {
            throw new InvalidOperationException("Search suggestions and the search icon require a search action.");
        }
        if (SignInUrl is not null && SignOutAction is not null)
            throw new InvalidOperationException("Choose sign in or sign out, not both.");
        if (ShowMenu && (menuContent is null || string.IsNullOrWhiteSpace(menuContent.GetContent())))
            throw new InvalidOperationException("The header menu requires trusted child content.");
        var interactive = SearchIcon || ShowMenu || ProfileUrl is not null || SignInUrl is not null || SignOutAction is not null;

        var header = new TagBuilder("div");
        header.AddCssClass("govuk-header__container");
        header.AddCssClass("govuk-width-container");
        header.AddCssClass("dfe-header__container");

        var logo = new TagBuilder("div");
        logo.AddCssClass("govuk-header__logo");
        logo.AddCssClass("dfe-header__logo");

        var homeLink = new TagBuilder("a");
        homeLink.AddCssClass("govuk-header__homepage-link");
        homeLink.AddCssClass("dfe-logo-link");
        homeLink.Attributes["href"] = ValidateUrl(HomeUrl, nameof(HomeUrl));

        var image = new TagBuilder("img");
        image.TagRenderMode = TagRenderMode.SelfClosing;
        image.AddCssClass("govuk-header__logotype");
        image.Attributes["src"] = ValidateUrl(LogoUrl, nameof(LogoUrl));
        image.Attributes["alt"] = "Department for Education";
        image.Attributes["width"] = "276";
        image.Attributes["height"] = "30";
        homeLink.InnerHtml.AppendHtml(image);
        logo.InnerHtml.AppendHtml(homeLink);
        header.InnerHtml.AppendHtml(logo);

        var actions = new TagBuilder("div");
        actions.AddCssClass("dfe-header__actions");
        if (SearchAction is not null)
        {
            var form = BuildSearchForm(SearchAction);
            if (SearchIcon)
            {
                var panel = new TagBuilder("div");
                panel.AddCssClass("dfe-header__search-panel");
                panel.InnerHtml.AppendHtml(form);
                actions.InnerHtml.AppendHtml(Disclosure("dfe-header__search-toggle", "Search", panel, true));
            }
            else
                (interactive ? actions : header).InnerHtml.AppendHtml(form);
        }
        if (ProfileUrl is not null)
            actions.InnerHtml.AppendHtml(ActionLink(ProfileUrl, ProfileText));
        if (SignInUrl is not null)
            actions.InnerHtml.AppendHtml(ActionLink(SignInUrl, "Sign in"));
        if (SignOutAction is not null)
            actions.InnerHtml.AppendHtml(BuildSignOutForm(SignOutAction));
        if (ShowMenu)
        {
            var panel = new TagBuilder("nav");
            panel.AddCssClass("dfe-mega-menu");
            panel.Attributes["aria-label"] = RequiredText(MenuLabel) + " links";
            panel.InnerHtml.AppendHtml(menuContent!);
            actions.InnerHtml.AppendHtml(Disclosure("dfe-header__menu", MenuLabel, panel));
        }
        if (interactive)
            header.InnerHtml.AppendHtml(actions);

        if (!string.IsNullOrWhiteSpace(ServiceName))
        {
            var serviceLink = new TagBuilder("a");
            serviceLink.AddCssClass("govuk-service-navigation__link");
            serviceLink.Attributes["href"] = homeLink.Attributes["href"];
            serviceLink.InnerHtml.Append(ServiceName);

            var serviceName = new TagBuilder("span");
            serviceName.AddCssClass("govuk-service-navigation__service-name");
            serviceName.InnerHtml.AppendHtml(serviceLink);

            var navigationContainer = new TagBuilder("div");
            navigationContainer.AddCssClass("govuk-service-navigation__container");
            navigationContainer.InnerHtml.AppendHtml(serviceName);

            var widthContainer = new TagBuilder("div");
            widthContainer.AddCssClass("govuk-width-container");
            widthContainer.InnerHtml.AppendHtml(navigationContainer);

            var navigation = new TagBuilder("section");
            navigation.AddCssClass("govuk-service-navigation");
            navigation.Attributes["aria-label"] = "Service information";
            navigation.Attributes["data-module"] = "govuk-service-navigation";
            navigation.InnerHtml.AppendHtml(widthContainer);
            output.PostElement.SetHtmlContent(navigation);
        }

        output.TagName = "header";
        output.TagMode = TagMode.StartTagAndEndTag;
        output.Attributes.Clear();
        output.Attributes.SetAttribute("class", "govuk-header" + (interactive ? " dfe-header--interactive" : ""));
        output.Content.SetHtmlContent(header);
    }

    private TagBuilder BuildSearchForm(string action)
    {
        var form = new TagBuilder("form");
        form.AddCssClass("dfe-header-search");
        form.Attributes["role"] = "search";
        form.Attributes["aria-label"] = RequiredText(SearchLabel);
        form.Attributes["method"] = "get";
        form.Attributes["action"] = ValidateUrl(action, nameof(SearchAction));
        if (SearchSuggestionsUrl is not null)
        {
            form.Attributes["data-dfe-search-suggestions"] = ValidateSuggestionsUrl(SearchSuggestionsUrl);
        }

        var label = new TagBuilder("label");
        label.AddCssClass("dfe-header-search__label");

        var labelText = new TagBuilder("span");
        labelText.AddCssClass("govuk-visually-hidden");
        labelText.InnerHtml.Append(SearchLabel);
        label.InnerHtml.AppendHtml(labelText);

        var input = new TagBuilder("input") { TagRenderMode = TagRenderMode.SelfClosing };
        input.AddCssClass("dfe-header-search__input");
        input.Attributes["type"] = "search";
        input.Attributes["enterkeyhint"] = "search";
        input.Attributes["spellcheck"] = "true";
        input.Attributes["name"] = "q";
        input.Attributes["value"] = SearchQuery ?? string.Empty;
        input.Attributes["placeholder"] = SearchLabel;
        label.InnerHtml.AppendHtml(input);
        form.InnerHtml.AppendHtml(label);

        var button = new TagBuilder("button");
        button.AddCssClass("dfe-header-search__button");
        button.Attributes["type"] = "submit";

        var buttonText = new TagBuilder("span");
        buttonText.AddCssClass("govuk-visually-hidden");
        buttonText.InnerHtml.Append("Search");
        button.InnerHtml.AppendHtml(buttonText);
        button.InnerHtml.AppendHtml(SearchSvg);
        form.InnerHtml.AppendHtml(button);
        return form;
    }

    private static TagBuilder ActionLink(string url, string text)
    {
        var link = new TagBuilder("a");
        link.AddCssClass("govuk-header__link dfe-header__action");
        link.Attributes["href"] = ValidateUrl(url, nameof(url));
        link.InnerHtml.Append(RequiredText(text));
        return link;
    }

    private static TagBuilder Disclosure(string cssClass, string text, TagBuilder content, bool icon = false)
    {
        var details = new TagBuilder("details");
        details.AddCssClass(cssClass);
        details.Attributes["data-dfe-header-disclosure"] = string.Empty;
        var summary = new TagBuilder("summary");
        summary.AddCssClass("govuk-header__link dfe-header__action");
        if (icon)
        {
            var label = new TagBuilder("span");
            label.AddCssClass("govuk-visually-hidden");
            label.InnerHtml.Append(RequiredText(text));
            summary.InnerHtml.AppendHtml(label);
            summary.InnerHtml.AppendHtml(SearchSvg);
        }
        else
            summary.InnerHtml.Append(RequiredText(text));
        details.InnerHtml.AppendHtml(summary);
        details.InnerHtml.AppendHtml(content);
        return details;
    }

    private TagBuilder BuildSignOutForm(string action)
    {
        var url = ValidateUrl(action, nameof(SignOutAction));
        if (!url.StartsWith('/'))
            throw new ArgumentException("Sign out must post to a root-relative service endpoint.", nameof(action));
        if (antiforgery is null || ViewContext is null)
            throw new InvalidOperationException("Sign out requires ASP.NET Core antiforgery services and a view context.");
        var tokens = antiforgery.GetAndStoreTokens(ViewContext.HttpContext);
        var form = new TagBuilder("form");
        form.AddCssClass("dfe-header__sign-out");
        form.Attributes["method"] = "post";
        form.Attributes["action"] = url;
        var token = new TagBuilder("input") { TagRenderMode = TagRenderMode.SelfClosing };
        token.Attributes["type"] = "hidden";
        token.Attributes["name"] = tokens.FormFieldName;
        token.Attributes["value"] = tokens.RequestToken
            ?? throw new InvalidOperationException("The sign-out antiforgery request token is missing.");
        var button = new TagBuilder("button");
        button.AddCssClass("govuk-header__link dfe-header__action");
        button.Attributes["type"] = "submit";
        button.InnerHtml.Append("Sign out");
        form.InnerHtml.AppendHtml(token);
        form.InnerHtml.AppendHtml(button);
        return form;
    }

    private static string RequiredText(string text) => !string.IsNullOrWhiteSpace(text)
        ? text : throw new ArgumentException("Header control labels must not be empty.", nameof(text));

    private static string ValidateSuggestionsUrl(string value)
    {
        var url = ValidateUrl(value, nameof(value));
        if (!url.StartsWith('/') || url.Contains('#') || url.Any(char.IsControl) || url.Any(char.IsWhiteSpace))
        {
            throw new ArgumentException("Search suggestions require a root-relative URL without whitespace or a fragment.", nameof(value));
        }
        return url;
    }

    private static string ValidateUrl(string value, string parameterName)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            throw new ArgumentException("A URL is required.", parameterName);
        }
        if (value.Any(c => char.IsWhiteSpace(c) || char.IsControl(c) || c == '\\'))
            throw new ArgumentException("Header URLs must not contain whitespace, control characters or backslashes.", parameterName);

        if (Uri.TryCreate(value, UriKind.Absolute, out var absoluteUri) &&
            (absoluteUri.Scheme == Uri.UriSchemeHttp || absoluteUri.Scheme == Uri.UriSchemeHttps))
        {
            return value;
        }

        if (value.StartsWith('/') &&
            !value.StartsWith("//", StringComparison.Ordinal) &&
            !value.Contains('\\'))
        {
            return value;
        }

        throw new ArgumentException("Only root-relative and HTTP(S) URLs are allowed.", parameterName);
    }
}
