using System.Text.Json;
using IELTSGrading.Core.Models.Responses;
using Microsoft.AspNetCore.Hosting;

namespace IELTSGrading.API.Demo.Services;

/// <summary>
/// Service để lưu và đọc grading results từ file system
/// </summary>
public class GradingResultStorageService
{
    private readonly string _storageDirectory;
    private readonly ILogger<GradingResultStorageService> _logger;
    private readonly JsonSerializerOptions _jsonOptions;

    public GradingResultStorageService(IWebHostEnvironment environment, ILogger<GradingResultStorageService> logger)
    {
        _logger = logger;
        _storageDirectory = Path.Combine(environment.ContentRootPath, "grading-results");
        
        // Tạo thư mục nếu chưa tồn tại
        if (!Directory.Exists(_storageDirectory))
        {
            Directory.CreateDirectory(_storageDirectory);
            _logger.LogInformation("Created grading results directory: {Directory}", _storageDirectory);
        }

        _jsonOptions = new JsonSerializerOptions
        {
            WriteIndented = true,
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase
        };
    }

    /// <summary>
    /// Lưu grading response vào file
    /// </summary>
    public async Task<string> SaveGradingResultAsync(GradingResponseV2 response)
    {
        var id = Guid.NewGuid().ToString();
        var fileName = $"{id}.json";
        var filePath = Path.Combine(_storageDirectory, fileName);

        var metadata = new GradingResultMetadata
        {
            Id = id,
            CreatedAt = DateTime.UtcNow,
            OverallScore = response.Overall.Scores.Overall,
            Prompt = response.Prompt,
            ProcessingTime = response.ProcessingTime,
            Timestamp = response.Timestamp
        };

        var resultToSave = new GradingResultWithMetadata
        {
            Metadata = metadata,
            Response = response
        };

        var json = JsonSerializer.Serialize(resultToSave, _jsonOptions);
        await File.WriteAllTextAsync(filePath, json);

        _logger.LogInformation("Saved grading result with ID: {Id} to {FilePath}", id, filePath);
        return id;
    }

    /// <summary>
    /// Lấy grading result theo ID
    /// </summary>
    public async Task<GradingResultWithMetadata?> GetGradingResultAsync(string id)
    {
        var fileName = $"{id}.json";
        var filePath = Path.Combine(_storageDirectory, fileName);

        if (!File.Exists(filePath))
        {
            _logger.LogWarning("Grading result not found: {Id}", id);
            return null;
        }

        try
        {
            var json = await File.ReadAllTextAsync(filePath);
            var result = JsonSerializer.Deserialize<GradingResultWithMetadata>(json, _jsonOptions);
            return result;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error reading grading result: {Id}", id);
            return null;
        }
    }

    /// <summary>
    /// Lấy danh sách grading results với pagination
    /// </summary>
    public async Task<GradingResultListResponse> ListGradingResultsAsync(int page = 1, int pageSize = 20)
    {
        if (page < 1) page = 1;
        if (pageSize < 1 || pageSize > 100) pageSize = 20;

        var files = Directory.GetFiles(_storageDirectory, "*.json")
            .OrderByDescending(f => File.GetCreationTime(f))
            .ToList();

        var totalCount = files.Count;
        var skip = (page - 1) * pageSize;
        var pagedFiles = files.Skip(skip).Take(pageSize).ToList();

        var items = new List<GradingResultListItem>();

        foreach (var filePath in pagedFiles)
        {
            try
            {
                var json = await File.ReadAllTextAsync(filePath);
                var result = JsonSerializer.Deserialize<GradingResultWithMetadata>(json, _jsonOptions);
                
                if (result?.Metadata != null)
                {
                    items.Add(new GradingResultListItem
                    {
                        Id = result.Metadata.Id,
                        OverallScore = result.Metadata.OverallScore,
                        Prompt = result.Metadata.Prompt,
                        CreatedAt = result.Metadata.CreatedAt,
                        ProcessingTime = result.Metadata.ProcessingTime
                    });
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Error reading file for list: {FilePath}", filePath);
            }
        }

        return new GradingResultListResponse
        {
            Items = items,
            TotalCount = totalCount,
            Page = page,
            PageSize = pageSize,
            TotalPages = (int)Math.Ceiling(totalCount / (double)pageSize)
        };
    }
}

/// <summary>
/// Metadata cho grading result
/// </summary>
public class GradingResultMetadata
{
    public required string Id { get; set; }
    public DateTime CreatedAt { get; set; }
    public decimal OverallScore { get; set; }
    public required string Prompt { get; set; }
    public required string ProcessingTime { get; set; }
    public DateTime Timestamp { get; set; }
}

/// <summary>
/// Grading result với metadata
/// </summary>
public class GradingResultWithMetadata
{
    public required GradingResultMetadata Metadata { get; set; }
    public required GradingResponseV2 Response { get; set; }
}

/// <summary>
/// Item trong danh sách grading results
/// </summary>
public class GradingResultListItem
{
    public required string Id { get; set; }
    public decimal OverallScore { get; set; }
    public required string Prompt { get; set; }
    public DateTime CreatedAt { get; set; }
    public required string ProcessingTime { get; set; }
}

/// <summary>
/// Response cho list API
/// </summary>
public class GradingResultListResponse
{
    public List<GradingResultListItem> Items { get; set; } = new();
    public int TotalCount { get; set; }
    public int Page { get; set; }
    public int PageSize { get; set; }
    public int TotalPages { get; set; }
}

