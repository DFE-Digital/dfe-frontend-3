using Microsoft.AspNetCore.Mvc.Rendering;
using Microsoft.AspNetCore.Razor.TagHelpers;

namespace DfE.Frontend3.TagHelpers;

[HtmlTargetElement("dfe-context-menu")]
public sealed class DfEContextMenuTagHelper : DfEComponentTagHelper
{
    public string Label { get; set; } = "Actions";

    public bool Icon { get; set; }

    protected override void Render(TagHelperOutput output, TagHelperContent body)
    {
        var label = RequiredText(Label, "label");
        Root(output, "div", "dfe-context-menu" + (Icon ? " dfe-context-menu--icon" : ""));
        output.Attributes.SetAttribute("data-dfe-context-menu", string.Empty);
        var trigger = Tag("button", "govuk-button govuk-button--secondary dfe-context-menu__toggle");
        trigger.MergeAttribute("type", "button");
        trigger.MergeAttribute("disabled", "disabled");
        if (Icon)
        {
            trigger.MergeAttribute("title", label);
            var icon = Tag("span", "material-symbols-outlined", "more_vert");
            icon.MergeAttribute("aria-hidden", "true");
            trigger.InnerHtml.AppendHtml(icon);
            trigger.InnerHtml.AppendHtml(Tag("span", "govuk-visually-hidden", label));
        }
        else
        {
            trigger.InnerHtml.Append(label);
        }
        output.Content.AppendHtml(trigger);
        var list = TagWithBody("ul", "dfe-context-menu__list", body);
        list.MergeAttribute("role", "list");
        list.MergeAttribute("aria-label", label);
        output.Content.AppendHtml(list);
    }
}

public abstract class DfENavigationTagHelper : DfEComponentTagHelper
{
    public string Label { get; set; } = string.Empty;

    protected abstract string CssClass { get; }

    protected override void Render(TagHelperOutput output, TagHelperContent body)
    {
        Root(output, "nav", CssClass);
        Attr(output, "aria-label", RequiredText(Label, "label"));
        output.Content.AppendHtml(TagWithBody("ul", CssClass + "__list", body));
    }
}

[HtmlTargetElement("dfe-side-navigation")]
public sealed class DfESideNavigationTagHelper : DfENavigationTagHelper
{
    protected override string CssClass => "dfe-side-navigation";
}

[HtmlTargetElement("dfe-sub-navigation")]
public sealed class DfESubNavigationTagHelper : DfENavigationTagHelper
{
    public bool Sticky { get; set; }

    protected override string CssClass => "dfe-sub-navigation";

    protected override void Render(TagHelperOutput output, TagHelperContent body)
    {
        base.Render(output, body);
        Attr(output, "class", "dfe-sub-navigation dfe-page-navigation" + (Sticky ? "" : " dfe-page-navigation--static"));
        Attr(output, "data-dfe-sub-navigation", string.Empty);
    }
}

[HtmlTargetElement("dfe-timeline")]
public sealed class DfETimelineTagHelper : DfEComponentTagHelper
{
    public string Label { get; set; } = string.Empty;

    protected override void Render(TagHelperOutput output, TagHelperContent body)
    {
        Root(output, "ol", "dfe-timeline");
        Attr(output, "aria-label", RequiredText(Label, "label"));
        output.Content.AppendHtml(body);
    }
}

[HtmlTargetElement("dfe-toolbar")]
public sealed class DfEToolbarTagHelper : DfEComponentTagHelper
{
    public string Label { get; set; } = string.Empty;

    protected override void Render(TagHelperOutput output, TagHelperContent body)
    {
        Root(output, "div", "dfe-toolbar");
        Attr(output, "role", "group");
        Attr(output, "aria-label", RequiredText(Label, "label"));
        output.Content.AppendHtml(body);
    }
}

public abstract class DfEDialogTagHelper : DfEComponentTagHelper
{
    public string Id { get; set; } = string.Empty;

    public string Title { get; set; } = string.Empty;

    protected abstract string CssClass { get; }

    protected virtual string CloseLabel => "Close";

    protected static TagBuilder IconCloseButton(string label)
    {
        var close = Tag("button", "dfe-modal__close", null);
        close.MergeAttribute("type", "button");
        close.MergeAttribute("data-dfe-dialog-close", string.Empty);
        close.MergeAttribute("disabled", "disabled");
        close.MergeAttribute("aria-label", label);
        close.MergeAttribute("title", label);
        close.InnerHtml.AppendHtml("""<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" focusable="false"><path d="m6 6 12 12M18 6 6 18"></path></svg>""");
        return close;
    }

    protected override void Render(TagHelperOutput output, TagHelperContent body)
    {
        var id = SafeId(Id);
        // AnJo - 2026-12-13 - The blade uses the same header and icon close button as the modal so closing is consistent.
        var header = Tag("div", "dfe-modal__header");
        var heading = Tag("h2", "dfe-modal__title", RequiredText(Title, "title"));
        heading.MergeAttribute("id", id + "-title");
        header.InnerHtml.AppendHtml(heading);
        header.InnerHtml.AppendHtml(IconCloseButton(CloseLabel));

        // AnJo - 2026-12-13 - Rendered open so content works without JavaScript; the script closes it and upgrades to showModal.
        Root(output, "dialog", "dfe-dialog " + CssClass);
        Attr(output, "id", id);
        output.Attributes.SetAttribute("open", string.Empty);
        output.Attributes.SetAttribute("data-dfe-dialog", string.Empty);
        Attr(output, "aria-labelledby", id + "-title");
        output.Content.AppendHtml(header);
        output.Content.AppendHtml(TagWithBody("div", "dfe-dialog__body", body));
    }
}

[HtmlTargetElement("dfe-modal")]
public sealed class DfEModalTagHelper : DfEDialogTagHelper
{
    private TagHelperContent? footer;

    public string Position { get; set; } = "middle";

    public string Size { get; set; } = "medium";

    protected override string CssClass => "dfe-modal";

    public override void Init(TagHelperContext context) =>
        context.Items[typeof(DfEModalTagHelper)] = this;

    internal void SetFooter(TagHelperContent content)
    {
        if (footer is not null)
        {
            throw new InvalidOperationException("A modal must have at most one dfe-modal-footer.");
        }
        footer = content;
    }

    protected override void Render(TagHelperOutput output, TagHelperContent body)
    {
        if (Position is not ("bottom" or "top" or "middle"))
        {
            throw new InvalidOperationException("The modal position must be bottom, top or middle.");
        }
        if (Size is not ("small" or "medium" or "large"))
        {
            throw new InvalidOperationException("The modal size must be small, medium or large.");
        }
        var id = SafeId(Id);
        Root(output, "dialog", $"dfe-dialog dfe-modal dfe-modal--{Position} dfe-modal--{Size}");
        Attr(output, "id", id);
        Attr(output, "aria-labelledby", id + "-title");
        output.Attributes.SetAttribute("open", string.Empty);
        output.Attributes.SetAttribute("data-dfe-dialog", string.Empty);
        var header = Tag("div", "dfe-modal__header");
        var heading = Tag("h2", "dfe-modal__title", RequiredText(Title, "title"));
        heading.MergeAttribute("id", id + "-title");
        header.InnerHtml.AppendHtml(heading);
        var close = CloseButton("dfe-modal__close", null);
        close.MergeAttribute("aria-label", "Close modal");
        close.MergeAttribute("title", "Close modal");
        close.InnerHtml.AppendHtml("""<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" focusable="false"><path d="m6 6 12 12M18 6 6 18"></path></svg>""");
        header.InnerHtml.AppendHtml(close);
        output.Content.AppendHtml(header);
        output.Content.AppendHtml(TagWithBody("div", "dfe-dialog__body", body));
        var actions = Tag("div", "dfe-modal__footer");
        if (footer is not null)
        {
            actions.InnerHtml.AppendHtml(footer);
        }
        else
        {
            actions.InnerHtml.AppendHtml(CloseButton("govuk-button govuk-button--secondary", "Close"));
        }
        output.Content.AppendHtml(actions);
    }

    private static TagBuilder CloseButton(string cssClass, string? text)
    {
        var button = Tag("button", cssClass, text);
        button.MergeAttribute("type", "button");
        button.MergeAttribute("data-dfe-dialog-close", string.Empty);
        button.MergeAttribute("disabled", "disabled");
        return button;
    }
}

[HtmlTargetElement("dfe-modal-footer", ParentTag = "dfe-modal")]
public sealed class DfEModalFooterTagHelper : TagHelper
{
    public override async Task ProcessAsync(TagHelperContext context, TagHelperOutput output)
    {
        if (!context.Items.TryGetValue(typeof(DfEModalTagHelper), out var owner) || owner is not DfEModalTagHelper modal)
        {
            throw new InvalidOperationException("A dfe-modal-footer must belong to a dfe-modal.");
        }
        modal.SetFooter(await output.GetChildContentAsync());
        output.SuppressOutput();
    }
}

[HtmlTargetElement("dfe-context-blade")]
public sealed class DfEContextBladeTagHelper : DfEDialogTagHelper
{
    protected override string CssClass => "dfe-context-blade";

    protected override string CloseLabel => "Close context blade";
}
