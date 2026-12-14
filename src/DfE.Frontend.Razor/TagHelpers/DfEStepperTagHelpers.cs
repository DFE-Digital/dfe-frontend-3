using Microsoft.AspNetCore.Razor.TagHelpers;

namespace DfE.Frontend3.TagHelpers;

[HtmlTargetElement("dfe-stepper")]
public sealed class DfEStepperTagHelper : DfEComponentTagHelper
{
    public string Label { get; set; } = string.Empty;

    public bool Horizontal { get; set; }

    protected override void Render(TagHelperOutput output, TagHelperContent body)
    {
        Root(output, "div", "dfe-stepper" + (Horizontal ? " dfe-stepper--horizontal" : ""));
        var list = TagWithBody("ol", "dfe-stepper__list", body);
        list.MergeAttribute("role", "list");
        list.MergeAttribute("aria-label", RequiredText(Label, "label"));
        output.Content.AppendHtml(list);
    }
}

[HtmlTargetElement("dfe-step")]
public sealed class DfEStepTagHelper : DfEComponentTagHelper
{
    public string Title { get; set; } = string.Empty;

    public string Status { get; set; } = "pending";

    public string? StatusText { get; set; }

    public string? Description { get; set; }

    public string? Href { get; set; }

    protected override void Render(TagHelperOutput output, TagHelperContent body)
    {
        var status = Status switch
        {
            "complete" => "Complete",
            "current" => "In progress",
            "pending" => "Not started",
            "error" => "Needs attention",
            _ => throw new InvalidOperationException("The step status must be complete, current, pending or error.")
        };
        var title = RequiredText(Title, "title");
        Root(output, "li", "dfe-stepper__item dfe-stepper__item--" + Status);
        if (Status == "current")
        {
            Attr(output, "aria-current", "step");
        }
        var number = Tag("span", "dfe-stepper__number");
        number.MergeAttribute("aria-hidden", "true");
        output.Content.AppendHtml(number);
        var content = Tag("div", "dfe-stepper__content");
        var heading = Tag(Href is null ? "span" : "a", (Href is null ? "" : "govuk-link ") + "dfe-stepper__title", title);
        if (Href is not null)
        {
            heading.MergeAttribute("href", SafeTarget(Href));
        }
        content.InnerHtml.AppendHtml(heading);
        content.InnerHtml.AppendHtml(Tag("span", "dfe-stepper__status", StatusText is null ? status : RequiredText(StatusText, "status-text")));
        if (Description is not null)
        {
            content.InnerHtml.AppendHtml(Tag("p", "dfe-stepper__description", RequiredText(Description, "description")));
        }
        content.InnerHtml.AppendHtml(body);
        output.Content.AppendHtml(content);
    }
}
