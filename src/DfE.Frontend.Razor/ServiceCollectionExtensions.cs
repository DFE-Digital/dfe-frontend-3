using Microsoft.Extensions.DependencyInjection;

namespace DfE.Frontend.Razor;

public static class ServiceCollectionExtensions
{
    public static IServiceCollection AddDfEFrontend(
        this IServiceCollection services,
        Action<DfEFrontendOptions>? configure = null)
    {
        ArgumentNullException.ThrowIfNull(services);

        services.AddOptions<DfEFrontendOptions>();
        if (configure is not null)
        {
            services.Configure(configure);
        }

        return services;
    }
}
