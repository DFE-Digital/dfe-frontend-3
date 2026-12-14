using System.Globalization;
using Microsoft.AspNetCore.Mvc.Rendering;
using Microsoft.AspNetCore.Razor.TagHelpers;

namespace DfE.Frontend3.TagHelpers;

// AnJo - 2026-12-13 - Shared base: validates options, encodes every parameter and leaves only child content as trusted markup.
public abstract class DfEComponentTagHelper : TagHelper
{
    public sealed override async Task ProcessAsync(TagHelperContext context, TagHelperOutput output)
    {
        ArgumentNullException.ThrowIfNull(output);
        var body = await output.GetChildContentAsync();
        output.TagMode = TagMode.StartTagAndEndTag;
        output.Attributes.Clear();
        output.Content.Clear();
        Render(output, body);
    }

    protected abstract void Render(TagHelperOutput output, TagHelperContent body);

    protected static void Root(TagHelperOutput output, string tag, string cssClass)
    {
        output.TagName = tag;
        output.Attributes.SetAttribute("class", cssClass);
    }

    protected static void Attr(TagHelperOutput output, string name, string? value)
    {
        if (value is not null)
        {
            output.Attributes.SetAttribute(name, value);
        }
    }

    protected static TagBuilder Tag(string tag, string? cssClass = null, string? text = null)
    {
        var builder = new TagBuilder(tag);
        if (cssClass is not null)
        {
            builder.AddCssClass(cssClass);
        }
        if (text is not null)
        {
            builder.InnerHtml.Append(text);
        }
        return builder;
    }

    protected static TagBuilder TagWithBody(string tag, string cssClass, TagHelperContent body)
    {
        var builder = Tag(tag, cssClass);
        builder.InnerHtml.AppendHtml(body);
        return builder;
    }

    protected static TagBuilder? OptionalImage(string? source, string? alternative, string cssClass)
    {
        if (source is null)
        {
            if (alternative is not null)
            {
                throw new InvalidOperationException("The image-alt option requires image-src.");
            }
            return null;
        }
        if (alternative is null)
        {
            throw new InvalidOperationException("An image requires image-alt; use an empty string for a decorative image.");
        }
        var image = Tag("img", cssClass);
        image.TagRenderMode = TagRenderMode.SelfClosing;
        image.MergeAttribute("src", SafeUrl(source, "image-src"));
        image.MergeAttribute("alt", alternative);
        image.MergeAttribute("loading", "lazy");
        image.MergeAttribute("decoding", "async");
        return image;
    }

    protected static string RequiredText(string? value, string name)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            throw new InvalidOperationException($"The {name} option is required.");
        }
        return value;
    }

    protected static string SafeId(string? value, string name = "id")
    {
        var text = RequiredText(value, name);
        if (!char.IsAsciiLetter(text[0]) || !text.All(c => char.IsAsciiLetterOrDigit(c) || c is '-' or '_'))
        {
            throw new InvalidOperationException($"The {name} option must start with a letter and contain only letters, digits, hyphens or underscores.");
        }
        return text;
    }

    protected static string SafeName(string? value, string name = "name")
    {
        var text = RequiredText(value, name);
        if (!char.IsAsciiLetter(text[0]) || !text.All(c => char.IsAsciiLetterOrDigit(c) || c is '-' or '_' or '.'))
        {
            throw new InvalidOperationException($"The {name} option must start with a letter and contain only letters, digits, hyphens, underscores or dots.");
        }
        return text;
    }

    protected static string SafeUrl(string? value, string name = "href")
    {
        var text = RequiredText(value, name);
        if (text.Any(c => c <= ' ' || c == '\u007f' || c == '\\'))
        {
            throw new InvalidOperationException($"The {name} URL must not contain whitespace, control characters or backslashes.");
        }
        if (text.StartsWith('/') && !text.StartsWith("//", StringComparison.Ordinal))
        {
            return text;
        }
        if (!Uri.TryCreate(text, UriKind.Absolute, out var uri) || (uri.Scheme != Uri.UriSchemeHttps && uri.Scheme != Uri.UriSchemeHttp))
        {
            throw new InvalidOperationException($"The {name} URL must be root-relative or HTTP(S).");
        }
        return text;
    }

    protected static string SafeTarget(string? value)
    {
        var text = RequiredText(value, "target");
        return text.StartsWith('#') ? "#" + SafeId(text[1..], "target") : SafeUrl(text, "target");
    }

    protected static string HeadingTag(int level, int minimum, int maximum)
    {
        if (level < minimum || level > maximum)
        {
            throw new InvalidOperationException($"The heading level must be between {minimum} and {maximum}.");
        }
        return "h" + level.ToString(CultureInfo.InvariantCulture);
    }

    protected static string Number(double value) => value.ToString("R", CultureInfo.InvariantCulture);

    protected static string Bool(bool value) => value ? "true" : "false";
}
