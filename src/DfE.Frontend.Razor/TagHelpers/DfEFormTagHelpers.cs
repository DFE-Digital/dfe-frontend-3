using Microsoft.AspNetCore.Razor.TagHelpers;

namespace DfE.Frontend3.TagHelpers;

[HtmlTargetElement("dfe-filter")]
public sealed class DfEFilterTagHelper : DfEComponentTagHelper
{
    public string Id { get; set; } = string.Empty;

    public string Label { get; set; } = string.Empty;

    public string Action { get; set; } = string.Empty;

    public string Method { get; set; } = "get";

    public string? ClearHref { get; set; }

    protected override void Render(TagHelperOutput output, TagHelperContent body)
    {
        if (!string.Equals(Method, "get", StringComparison.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException("The filter method must be get.");
        }
        var id = SafeId(Id);
        var form = Tag("form", "dfe-filter__content");
        form.MergeAttribute("method", "get");
        form.MergeAttribute("action", SafeUrl(Action, "action"));
        form.InnerHtml.AppendHtml(body);
        var submit = Tag("button", "govuk-button", "Apply filters");
        submit.MergeAttribute("type", "submit");
        var actions = Tag("div", "dfe-filter__actions");
        actions.InnerHtml.AppendHtml(submit);
        if (ClearHref is not null)
        {
            var clear = Tag("a", "govuk-link", "Clear all");
            clear.MergeAttribute("href", SafeUrl(ClearHref, "clear-href"));
            actions.InnerHtml.AppendHtml(clear);
        }
        form.InnerHtml.AppendHtml(actions);

        Root(output, "section", "dfe-filter");
        Attr(output, "id", id);
        Attr(output, "aria-labelledby", id + "-heading");
        var header = Tag("div", "dfe-filter__header");
        var heading = Tag("h2", "dfe-filter__title", RequiredText(Label, "label"));
        heading.MergeAttribute("id", id + "-heading");
        header.InnerHtml.AppendHtml(heading);
        output.Content.AppendHtml(header);
        output.Content.AppendHtml(form);
    }
}

[HtmlTargetElement("dfe-option-select")]
public sealed class DfEOptionSelectTagHelper : DfEComponentTagHelper
{
    public string Id { get; set; } = string.Empty;

    public string Label { get; set; } = string.Empty;

    public bool Searchable { get; set; } = true;

    protected override void Render(TagHelperOutput output, TagHelperContent body)
    {
        var label = RequiredText(Label, "label");
        Root(output, "details", "dfe-option-select");
        Attr(output, "id", SafeId(Id));
        output.Attributes.SetAttribute("open", string.Empty);
        output.Attributes.SetAttribute("data-dfe-option-select", string.Empty);
        Attr(output, "data-dfe-searchable", Bool(Searchable));
        output.Content.AppendHtml(Tag("summary", null, label));
        var fieldset = Tag("fieldset");
        fieldset.InnerHtml.AppendHtml(Tag("legend", "govuk-visually-hidden", label));
        fieldset.InnerHtml.AppendHtml(body);
        output.Content.AppendHtml(fieldset);
    }
}

[HtmlTargetElement("dfe-toggle-switch")]
public sealed class DfEToggleSwitchTagHelper : DfEComponentTagHelper
{
    public string Id { get; set; } = string.Empty;

    public string Name { get; set; } = string.Empty;

    public string Label { get; set; } = string.Empty;

    public bool Checked { get; set; }

    protected override void Render(TagHelperOutput output, TagHelperContent body)
    {
        var id = SafeId(Id);
        var input = Tag("input", "dfe-toggle-switch__input");
        input.MergeAttribute("type", "checkbox");
        input.MergeAttribute("role", "switch");
        input.MergeAttribute("id", id);
        input.MergeAttribute("name", SafeName(Name));
        if (Checked)
        {
            input.MergeAttribute("checked", "checked");
        }
        var label = Tag("label", "dfe-toggle-switch__label", RequiredText(Label, "label"));
        label.MergeAttribute("for", id);

        Root(output, "div", "dfe-toggle-switch");
        output.Content.AppendHtml(input);
        output.Content.AppendHtml(label);
    }
}

public abstract class DfESelectTagHelper : DfEComponentTagHelper
{
    public string Id { get; set; } = string.Empty;

    public string Name { get; set; } = string.Empty;

    public string Label { get; set; } = string.Empty;

    public bool Required { get; set; }

    protected abstract string Placeholder { get; }

    protected abstract bool UserPicker { get; }

    protected override void Render(TagHelperOutput output, TagHelperContent body)
    {
        var id = SafeId(Id);
        var label = Tag("label", "govuk-label", RequiredText(Label, "label"));
        label.MergeAttribute("for", id);
        var select = Tag("select", "govuk-select");
        select.MergeAttribute("id", id);
        select.MergeAttribute("name", SafeName(Name));
        select.MergeAttribute("data-dfe-autocomplete", string.Empty);
        if (UserPicker)
        {
            select.MergeAttribute("data-dfe-user-picker", string.Empty);
        }
        if (Required)
        {
            select.MergeAttribute("required", "required");
        }
        var empty = Tag("option", null, Placeholder);
        empty.MergeAttribute("value", string.Empty);
        select.InnerHtml.AppendHtml(empty);
        select.InnerHtml.AppendHtml(body);

        Root(output, "div", "govuk-form-group");
        output.Content.AppendHtml(label);
        output.Content.AppendHtml(select);
    }
}

[HtmlTargetElement("dfe-autocomplete")]
public sealed class DfEAutocompleteTagHelper : DfESelectTagHelper
{
    protected override string Placeholder => "Choose an option";

    protected override bool UserPicker => false;
}

[HtmlTargetElement("dfe-user-picker")]
public sealed class DfEUserPickerTagHelper : DfESelectTagHelper
{
    protected override string Placeholder => "Choose a user";

    protected override bool UserPicker => true;
}
