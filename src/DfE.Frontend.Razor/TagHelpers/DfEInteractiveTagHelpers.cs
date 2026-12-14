using Microsoft.AspNetCore.Razor.TagHelpers;

namespace DfE.Frontend3.TagHelpers;

[HtmlTargetElement("dfe-table")]
public sealed class DfETableTagHelper : DfEComponentTagHelper
{
    public string Id { get; set; } = string.Empty;

    public string Caption { get; set; } = string.Empty;

    public bool Searchable { get; set; }

    public bool Sortable { get; set; }

    public bool UseDataTables { get; set; }

    protected override void Render(TagHelperOutput output, TagHelperContent body)
    {
        var table = Tag("table", "govuk-table");
        table.InnerHtml.AppendHtml(Tag("caption", "govuk-table__caption", RequiredText(Caption, "caption")));
        table.InnerHtml.AppendHtml(body);

        Root(output, "div", "dfe-table");
        Attr(output, "id", SafeId(Id));
        output.Attributes.SetAttribute("data-dfe-table", string.Empty);
        Attr(output, "data-dfe-searchable", Bool(Searchable));
        Attr(output, "data-dfe-sortable", Bool(Sortable));
        if (UseDataTables)
        {
            output.Attributes.SetAttribute("data-dfe-datatable", string.Empty);
        }
        output.Content.AppendHtml(table);
    }
}

[HtmlTargetElement("dfe-print")]
public sealed class DfEPrintTagHelper : DfEComponentTagHelper
{
    public string Text { get; set; } = "Print this page";

    protected override void Render(TagHelperOutput output, TagHelperContent body)
    {
        var icon = Tag("span", "material-symbols-outlined", "print");
        icon.MergeAttribute("aria-hidden", "true");
        Root(output, "button", "govuk-link dfe-print");
        Attr(output, "type", "button");
        output.Attributes.SetAttribute("data-dfe-print", string.Empty);
        output.Attributes.SetAttribute("disabled", string.Empty);
        output.Content.AppendHtml(icon);
        output.Content.Append(RequiredText(Text, "text"));
    }
}

[HtmlTargetElement("dfe-reorderable-list")]
public sealed class DfEReorderableListTagHelper : DfEComponentTagHelper
{
    public string Id { get; set; } = string.Empty;

    public string Label { get; set; } = string.Empty;

    public string OrderName { get; set; } = "order";

    protected override void Render(TagHelperOutput output, TagHelperContent body)
    {
        Root(output, "ol", "dfe-reorderable-list");
        Attr(output, "id", SafeId(Id));
        Attr(output, "aria-label", RequiredText(Label, "label"));
        output.Attributes.SetAttribute("data-dfe-reorderable", string.Empty);
        Attr(output, "data-dfe-order-name", SafeName(OrderName, "order-name"));
        output.Content.AppendHtml(body);
    }
}
