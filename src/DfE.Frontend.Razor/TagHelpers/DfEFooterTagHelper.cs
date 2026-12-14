using Microsoft.AspNetCore.Mvc.Rendering;
using Microsoft.AspNetCore.Razor.TagHelpers;

namespace DfE.Frontend3.TagHelpers;

[HtmlTargetElement("dfe-footer")]
public sealed class DfEFooterTagHelper : TagHelper
{
    public override async Task ProcessAsync(TagHelperContext context, TagHelperOutput output)
    {
        var childContent = await output.GetChildContentAsync();
        var container = new TagBuilder("div");
        container.AddCssClass("govuk-footer__container");
        container.InnerHtml.AppendHtml(childContent);

        output.TagName = "footer";
        output.Attributes.Clear();
        output.Attributes.SetAttribute("class", "govuk-footer");
        output.Content.SetHtmlContent(container);
    }
}
