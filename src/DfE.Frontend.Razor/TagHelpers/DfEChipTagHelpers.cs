using Microsoft.AspNetCore.Razor.TagHelpers;

namespace DfE.Frontend3.TagHelpers;

[HtmlTargetElement("dfe-chip")]
public sealed class DfEChipTagHelper : DfEComponentTagHelper
{
    public string Text { get; set; } = string.Empty;

    public string? Href { get; set; }

    public string? RemoveHref { get; set; }

    public string RemoveText { get; set; } = "Remove";

    public bool Selected { get; set; }

    public string Size { get; set; } = "standard";

    public string? ImageSrc { get; set; }

    public string? ImageAlt { get; set; }

    protected override void Render(TagHelperOutput output, TagHelperContent body)
    {
        if (Size is not ("standard" or "large"))
        {
            throw new InvalidOperationException("The chip size must be standard or large.");
        }
        if (Href is not null && RemoveHref is not null)
        {
            throw new InvalidOperationException("Choose a linked chip or a removable chip, not both.");
        }
        var text = RequiredText(Text, "text");
        var image = OptionalImage(ImageSrc, ImageAlt, "dfe-chip__image");
        Root(output, Href is null ? "span" : "a", (Href is null ? "" : "govuk-link ") + "dfe-chip" +
            (Size == "large" ? " dfe-chip--large" : "") +
            (Selected ? " dfe-chip--selected" : "") + (RemoveHref is null ? "" : " dfe-chip--removable"));
        if (Href is not null)
        {
            Attr(output, "href", SafeUrl(Href));
        }
        if (image is not null)
        {
            output.Content.AppendHtml(image);
        }
        output.Content.AppendHtml(body);
        output.Content.AppendHtml(Tag("span", "dfe-chip__text", text));
        if (RemoveHref is not null)
        {
            var remove = Tag("a", "govuk-link dfe-chip__remove");
            remove.MergeAttribute("href", SafeUrl(RemoveHref, "remove-href"));
            remove.MergeAttribute("aria-label", RequiredText(RemoveText, "remove-text") + " " + text);
            remove.InnerHtml.AppendHtml("""
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="m7 7 10 10M17 7 7 17"></path></svg>
                """);
            output.Content.AppendHtml(remove);
        }
    }
}

[HtmlTargetElement("dfe-chip-group")]
public sealed class DfEChipGroupTagHelper : DfEComponentTagHelper
{
    public string Label { get; set; } = string.Empty;

    protected override void Render(TagHelperOutput output, TagHelperContent body)
    {
        Root(output, "ul", "dfe-chip-group");
        Attr(output, "role", "list");
        Attr(output, "aria-label", RequiredText(Label, "label"));
        output.Content.AppendHtml(body);
    }
}
