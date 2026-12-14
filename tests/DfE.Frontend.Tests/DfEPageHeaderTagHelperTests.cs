using DfE.Frontend3.TagHelpers;
using Microsoft.AspNetCore.Razor.TagHelpers;

namespace DfE.Frontend.Tests;

public sealed class DfEPageHeaderTagHelperTests
{
    [Fact]
    public async Task PageHeaderEncodesTextAndKeepsBreadcrumbsBeforeTheHeading()
    {
        var helper = new DfEPageHeaderTagHelper
        {
            Title = "<script>alert(1)</script>",
            Description = "<img src=x>",
            Id = "overview",
            IsDocumentation = true
        };
        var context = new TagHelperContext(new TagHelperAttributeList(), new Dictionary<object, object>(), "page-header");
        var output = new TagHelperOutput("dfe-page-header", new TagHelperAttributeList(),
            (_, _) => Task.FromResult<TagHelperContent>(
                new DefaultTagHelperContent().SetHtmlContent("<nav>Home</nav>")));

        await helper.ProcessAsync(context, output);

        var html = output.Content.GetContent();
        Assert.StartsWith("<nav>Home</nav><h1", html);
        Assert.Contains("&lt;script&gt;", html);
        Assert.Contains("&lt;img src=x&gt;", html);
        Assert.DoesNotContain("<script>", html);
        Assert.DoesNotContain("<img", html);
        Assert.Equal("overview", output.Attributes["id"].Value);
        Assert.Equal("dfe-page-header dfe-page-header--documentation", output.Attributes["class"].Value);
    }
}
