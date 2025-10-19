using IELTSGrading.AI.Core.Configuration;
using IELTSGrading.AI.Core.Services;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;

namespace IELTSGrading.AI.Core.Extensions;

public static class ServiceCollectionExtensions
{
    /// <summary>
    /// Register generic Gemini client (AI.Core layer)
    /// </summary>
    public static IServiceCollection AddGeminiClient(
        this IServiceCollection services, 
        IConfiguration configuration)
    {
        // Bind configuration
        services.Configure<GeminiOptions>(configuration.GetSection(GeminiOptions.SectionName));
        
        // Validate configuration on startup
        services.AddOptions<GeminiOptions>()
            .ValidateOnStart();
        
        // Register HTTP client (AddHttpClient automatically registers IGeminiClient -> GeminiClient)
        services.AddHttpClient<IGeminiClient, GeminiClient>((serviceProvider, client) =>
        {
            var options = serviceProvider.GetRequiredService<IOptions<GeminiOptions>>().Value;
            client.BaseAddress = new Uri(options.ApiUrl);
            client.Timeout = TimeSpan.FromSeconds(options.TimeoutSeconds);
        });
        
        return services;
    }
}

