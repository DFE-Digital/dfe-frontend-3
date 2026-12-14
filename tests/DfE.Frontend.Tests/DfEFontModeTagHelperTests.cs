using DfE.Frontend.Razor;
using DfE.Frontend3.TagHelpers;
using Microsoft.AspNetCore.Razor.TagHelpers;
using Microsoft.Extensions.Options;

namespace DfE.Frontend.Tests;

public sealed class DfEFontModeTagHelperTests
{
    [Theory]
    [InlineData(true, "inter")]
    [InlineData(false, "system")]
    public void FontModeIsWrittenToTheRootElement(bool useInterFont, string expectedMode)
    {
        var helper = new DfEFontModeTagHelper(
            Options.Create(new DfEFrontendOptions { UseInterFont = useInterFont }));
        var output = new TagHelperOutput(
            "html",
            new TagHelperAttributeList(),
            (_, _) => Task.FromResult<TagHelperContent>(new DefaultTagHelperContent()));

        helper.Process(
            new TagHelperContext(new TagHelperAttributeList(), new Dictionary<object, object>(), "font-test"),
            output);

        Assert.Equal(expectedMode, output.Attributes["data-dfe-font"].Value);
    }
}
