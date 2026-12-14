using DfE.Frontend.Razor;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;

namespace DfE.Frontend.Tests;

public sealed class DfEFrontendOptionsTests
{
    [Fact]
    public void InterFontIsEnabledByDefault()
    {
        Assert.True(new DfEFrontendOptions().UseInterFont);
    }

    [Fact]
    public void InterFontCanBeDisabledThroughServiceConfiguration()
    {
        var services = new ServiceCollection();
        services.AddDfEFrontend(options => options.UseInterFont = false);
        using var provider = services.BuildServiceProvider();

        var options = provider.GetRequiredService<IOptions<DfEFrontendOptions>>().Value;

        Assert.False(options.UseInterFont);
    }
}
