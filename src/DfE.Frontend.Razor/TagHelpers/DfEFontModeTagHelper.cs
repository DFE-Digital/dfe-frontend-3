using DfE.Frontend.Razor;
using Microsoft.AspNetCore.Razor.TagHelpers;
using Microsoft.Extensions.Options;

namespace DfE.Frontend3.TagHelpers;

[HtmlTargetElement("html")]
public sealed class DfEFontModeTagHelper(IOptions<DfEFrontendOptions> options) : TagHelper
{
    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        output.Attributes.SetAttribute(
            "data-dfe-font",
            options.Value.UseInterFont ? "inter" : "system");
    }
}
