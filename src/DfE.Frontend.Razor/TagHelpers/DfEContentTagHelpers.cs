using Microsoft.AspNetCore.Razor.TagHelpers;

namespace DfE.Frontend3.TagHelpers;

[HtmlTargetElement("dfe-back-to-top")]
public sealed class DfEBackToTopTagHelper : DfEComponentTagHelper
{
    public string Target { get; set; } = "#main-content";

    public string Text { get; set; } = "Back to top";

    public bool Fixed { get; set; }

    protected override void Render(TagHelperOutput output, TagHelperContent body)
    {
        Root(output, "a", "govuk-link dfe-back-to-top" + (Fixed ? " dfe-back-to-top--fixed" : ""));
        Attr(output, "href", SafeTarget(Target));
        output.Attributes.SetAttribute("data-dfe-back-to-top", string.Empty);
        if (Fixed)
        {
            output.Content.AppendHtml("""
                <svg class="dfe-back-to-top__icon" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m6 12 6-6 6 6M12 6v12"></path></svg>
                """);
        }
        output.Content.Append(RequiredText(Text, "text"));
    }
}

[HtmlTargetElement("dfe-badge")]
public sealed class DfEBadgeTagHelper : DfEComponentTagHelper
{
    private static readonly string[] Variants = ["grey", "blue", "green", "amber", "yellow", "red"];

    public string Text { get; set; } = string.Empty;

    public string? Variant { get; set; }

    protected override void Render(TagHelperOutput output, TagHelperContent body)
    {
        if (Variant is not null && !Variants.Contains(Variant, StringComparer.Ordinal))
        {
            throw new InvalidOperationException("The badge variant must be grey, blue, green, amber, yellow or red.");
        }
        Root(output, "span", Variant is null ? "dfe-badge" : $"dfe-badge dfe-badge--{Variant}");
        output.Content.Append(RequiredText(Text, "text"));
    }
}

[HtmlTargetElement("dfe-card")]
public sealed class DfECardTagHelper : DfEComponentTagHelper
{
    public string Title { get; set; } = string.Empty;

    public string? Href { get; set; }

    public int HeadingLevel { get; set; } = 3;

    public string? ImageSrc { get; set; }

    public string? ImageAlt { get; set; }

    public string? Header { get; set; }

    public string? Footer { get; set; }

    public bool FullLink { get; set; }

    protected override void Render(TagHelperOutput output, TagHelperContent body)
    {
        if (FullLink && Href is null)
        {
            throw new InvalidOperationException("A full-link card requires an href.");
        }
        var image = OptionalImage(ImageSrc, ImageAlt, "dfe-card__image");
        var title = RequiredText(Title, "title");
        var heading = Tag(HeadingTag(HeadingLevel, 2, 6), "dfe-card__title");
        if (Href is null)
        {
            heading.InnerHtml.Append(title);
        }
        else
        {
            var link = Tag("a", FullLink ? "govuk-link dfe-card__link" : "govuk-link", title);
            link.MergeAttribute("href", SafeUrl(Href));
            heading.InnerHtml.AppendHtml(link);
        }
        Root(output, "article", "dfe-card" + (FullLink ? " dfe-card--linked" : ""));
        if (Header is not null)
        {
            output.Content.AppendHtml(Tag("div", "dfe-card__header", RequiredText(Header, "header")));
        }
        if (image is not null)
        {
            output.Content.AppendHtml(image);
        }
        var content = Tag("div", "dfe-card__body");
        content.InnerHtml.AppendHtml(heading);
        content.InnerHtml.AppendHtml(body);
        output.Content.AppendHtml(content);
        if (Footer is not null)
        {
            output.Content.AppendHtml(Tag("div", "dfe-card__footer", RequiredText(Footer, "footer")));
        }
    }
}

[HtmlTargetElement("dfe-card-grid")]
public sealed class DfECardGridTagHelper : DfEComponentTagHelper
{
    protected override void Render(TagHelperOutput output, TagHelperContent body)
    {
        Root(output, "div", "dfe-card-grid");
        output.Content.AppendHtml(body);
    }
}

[HtmlTargetElement("dfe-download")]
public sealed class DfEDownloadTagHelper : DfEComponentTagHelper
{
    public string Href { get; set; } = string.Empty;

    public string Text { get; set; } = string.Empty;

    public string? FileType { get; set; }

    public string? FileSize { get; set; }

    protected override void Render(TagHelperOutput output, TagHelperContent body)
    {
        var link = Tag("a", "govuk-link dfe-download__link", RequiredText(Text, "text"));
        link.MergeAttribute("href", SafeUrl(Href));
        Root(output, "div", "dfe-download");
        output.Content.AppendHtml(link);

        var details = string.Join(", ", new[] { FileType, FileSize }.Where(v => v is not null).Select(v => RequiredText(v, "file metadata")));
        if (details.Length > 0)
        {
            output.Content.AppendHtml(Tag("span", "dfe-download__meta", $" ({details})"));
        }
    }
}

[HtmlTargetElement("dfe-downloads")]
public sealed class DfEDownloadsTagHelper : DfEComponentTagHelper
{
    public string Title { get; set; } = "Documents";

    protected override void Render(TagHelperOutput output, TagHelperContent body)
    {
        Root(output, "section", "dfe-downloads");
        output.Content.AppendHtml(Tag("h2", "govuk-heading-m", RequiredText(Title, "title")));
        output.Content.AppendHtml(TagWithBody("ul", "govuk-list", body));
    }
}

[HtmlTargetElement("dfe-hero")]
public sealed class DfEHeroTagHelper : DfEComponentTagHelper
{
    public string Title { get; set; } = string.Empty;

    public string? Eyebrow { get; set; }

    public string? Description { get; set; }

    public int HeadingLevel { get; set; } = 2;

    protected override void Render(TagHelperOutput output, TagHelperContent body)
    {
        Root(output, "header", "dfe-hero");
        var inner = Tag("div", "dfe-hero__inner");
        if (!string.IsNullOrWhiteSpace(Eyebrow))
        {
            inner.InnerHtml.AppendHtml(Tag("p", "dfe-hero__eyebrow", Eyebrow));
        }
        inner.InnerHtml.AppendHtml(Tag(HeadingTag(HeadingLevel, 1, 6), "dfe-hero__title", RequiredText(Title, "title")));
        if (!string.IsNullOrWhiteSpace(Description))
        {
            inner.InnerHtml.AppendHtml(Tag("p", "dfe-hero__description", Description));
        }
        inner.InnerHtml.AppendHtml(body);
        output.Content.AppendHtml(inner);
    }
}

[HtmlTargetElement("dfe-stat-card")]
public sealed class DfEStatCardTagHelper : DfEComponentTagHelper
{
    public string Title { get; set; } = string.Empty;

    public string Value { get; set; } = string.Empty;

    public string? Description { get; set; }

    public int HeadingLevel { get; set; } = 3;

    protected override void Render(TagHelperOutput output, TagHelperContent body)
    {
        Root(output, "article", "dfe-stat-card");
        output.Content.AppendHtml(Tag(HeadingTag(HeadingLevel, 2, 6), "dfe-stat-card__title", RequiredText(Title, "title")));
        output.Content.AppendHtml(Tag("p", "dfe-stat-card__value", RequiredText(Value, "value")));
        if (!string.IsNullOrWhiteSpace(Description))
        {
            output.Content.AppendHtml(Tag("p", "dfe-stat-card__description", Description));
        }
    }
}

[HtmlTargetElement("dfe-intervention")]
public sealed class DfEInterventionTagHelper : DfEComponentTagHelper
{
    public string Title { get; set; } = string.Empty;

    public string? Description { get; set; }

    public string? FocusTarget { get; set; }

    protected override void Render(TagHelperOutput output, TagHelperContent body)
    {
        var title = RequiredText(Title, "title");
        Root(output, "aside", "dfe-intervention");
        output.Attributes.SetAttribute("data-dfe-intervention", string.Empty);
        if (FocusTarget is not null)
        {
            Attr(output, "data-dfe-intervention-focus", SafeId(FocusTarget, "focus-target"));
        }
        Attr(output, "aria-label", title);
        output.Content.AppendHtml(Tag("h2", "dfe-intervention__title", title));
        if (!string.IsNullOrWhiteSpace(Description))
        {
            output.Content.AppendHtml(Tag("p", "dfe-intervention__description", Description));
        }
        output.Content.AppendHtml(body);
    }
}

[HtmlTargetElement("dfe-progress")]
public sealed class DfEProgressTagHelper : DfEComponentTagHelper
{
    public string Id { get; set; } = string.Empty;

    public string Label { get; set; } = string.Empty;

    public double Max { get; set; } = 100;

    public double Value { get; set; }

    public string? Colour { get; set; }

    public string Size { get; set; } = "normal";

    public bool Striped { get; set; }

    public bool Animated { get; set; }

    public bool Indeterminate { get; set; }

    public bool ShowPercentage { get; set; }

    public string? Text { get; set; }

    protected override void Render(TagHelperOutput output, TagHelperContent body)
    {
        var id = SafeId(Id);
        if (!double.IsFinite(Max) || !double.IsFinite(Value) || Max <= 0 || Value < 0 || Value > Max)
        {
            throw new InvalidOperationException("The progress max must be greater than 0 and the value must be between 0 and max.");
        }
        if (Colour is not null && Colour is not ("blue" or "green" or "yellow" or "red" or "purple" or "grey"))
        {
            throw new InvalidOperationException("The progress colour must be blue, green, yellow, red, purple or grey.");
        }
        if (Size is not ("small" or "normal" or "large"))
        {
            throw new InvalidOperationException("The progress size must be small, normal or large.");
        }
        if (Indeterminate && (Value != 0 || ShowPercentage))
        {
            throw new InvalidOperationException("Indeterminate progress cannot have a known value or show a percentage.");
        }
        var text = Text is not null ? RequiredText(Text, "text")
            : Indeterminate ? "In progress"
            : ShowPercentage ? Number(Math.Floor(Value / Max * 100 + 0.5)) + "%"
            : $"{Number(Value)} of {Number(Max)}";
        var label = Tag("label", "govuk-label", RequiredText(Label, "label"));
        label.MergeAttribute("for", id);
        var bar = Tag("progress", "dfe-progress__bar", text);
        bar.MergeAttribute("id", id);
        if (!Indeterminate)
        {
            bar.MergeAttribute("value", Number(Value));
        }
        bar.MergeAttribute("max", Number(Max));
        if (Text is not null || ShowPercentage || Indeterminate)
        {
            bar.MergeAttribute("aria-valuetext", text);
        }

        Root(output, "div", "dfe-progress" + (Colour is null ? "" : " dfe-progress--" + Colour)
            + (Size == "normal" ? "" : " dfe-progress--" + Size)
            + (Striped || Animated ? " dfe-progress--striped" : "")
            + (Animated ? " dfe-progress--animated" : ""));
        output.Content.AppendHtml(label);
        output.Content.AppendHtml(bar);
        output.Content.AppendHtml(Tag("span", "dfe-progress__text", text));
    }
}
