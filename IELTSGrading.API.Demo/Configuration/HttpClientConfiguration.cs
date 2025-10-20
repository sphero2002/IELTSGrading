using System.Net;

namespace IELTSGrading.API.Demo.Configuration;

/// <summary>
/// Configuration cho HttpClient để tối ưu hóa performance cho parallel API calls
/// </summary>
public static class HttpClientConfiguration
{
    /// <summary>
    /// Cấu hình HttpClient cho Gemini API với tối ưu hóa parallel processing
    /// </summary>
    public static void ConfigureGeminiHttpClient(HttpClient client)
    {
        // Tăng số lượng connection tối đa
        client.DefaultRequestHeaders.Connection.Add("keep-alive");
        
        // Cấu hình timeout
        client.Timeout = TimeSpan.FromMinutes(5); // 5 phút cho AI processing
        
        // Tối ưu hóa cho parallel requests
        ServicePointManager.DefaultConnectionLimit = 100; // Tăng connection limit
        ServicePointManager.UseNagleAlgorithm = false; // Tắt Nagle algorithm cho latency thấp
        ServicePointManager.Expect100Continue = false; // Tắt 100-continue để giảm round trips
    }
    
    /// <summary>
    /// Cấu hình HttpClientHandler cho optimal performance
    /// </summary>
    public static HttpClientHandler CreateOptimizedHandler()
    {
        return new HttpClientHandler()
        {
            MaxConnectionsPerServer = 50, // Tăng số connection per server
            UseCookies = false, // Không cần cookies cho API calls
            AutomaticDecompression = DecompressionMethods.GZip | DecompressionMethods.Deflate,
            UseProxy = false // Tắt proxy nếu không cần
        };
    }
}
