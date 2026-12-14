using Microsoft.AspNetCore.Mvc.Rendering;
using Microsoft.AspNetCore.Razor.TagHelpers;

namespace DfE.Frontend3.TagHelpers;

[HtmlTargetElement("dfe-page-header")]
public sealed class DfEPageHeaderTagHelper : TagHelper
{
    public string Title { get; set; } = string.Empty;

    public string? Description { get; set; }

    public string? Id { get; set; }

    public bool IsDocumentation { get; set; }

    public override async Task ProcessAsync(TagHelperContext context, TagHelperOutput output)
    {
        if (string.IsNullOrWhiteSpace(Title))
        {
            throw new InvalidOperationException("The page header requires a title.");
        }

        var childContent = await output.GetChildContentAsync();
        output.TagName = "header";
        output.TagMode = TagMode.StartTagAndEndTag;
        output.Attributes.Clear();
        output.Attributes.SetAttribute("class", IsDocumentation
            ? "dfe-page-header dfe-page-header--documentation"
            : "dfe-page-header");
        if (!string.IsNullOrWhiteSpace(Id))
        {
            output.Attributes.SetAttribute("id", Id);
        }
        output.Content.SetHtmlContent(childContent);

        var heading = new TagBuilder("h1");
        heading.AddCssClass("dfe-page-header__title");
        heading.InnerHtml.Append(Title);
        output.Content.AppendHtml(heading);

        if (!string.IsNullOrWhiteSpace(Description))
        {
            var description = new TagBuilder("p");
            description.AddCssClass("dfe-page-header__description");
            description.InnerHtml.Append(Description);
            output.Content.AppendHtml(description);
        }
    }
}
