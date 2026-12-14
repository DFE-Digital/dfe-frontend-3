using System.Collections.ObjectModel;
using System.Text.Json;

namespace DfE.Frontend.Razor;

public sealed record DfEDesignToken(string Name, string Value, string Category);

public static class DfEDesignTokens
{
    public static IReadOnlyList<DfEDesignToken> All { get; } = Load();

    private static ReadOnlyCollection<DfEDesignToken> Load()
    {
        using var stream = typeof(DfEDesignTokens).Assembly.GetManifestResourceStream("DfE.Frontend3.design-tokens.json")
            ?? throw new InvalidOperationException("The generated DfE design token manifest is missing.");
        var tokens = JsonSerializer.Deserialize<DfEDesignToken[]>(stream, JsonSerializerOptions.Web)
            ?? throw new InvalidOperationException("The DfE design token manifest must contain an array.");
        return Array.AsReadOnly(tokens);
    }
}
