using System.Linq;
using System.Text.Json;
using IELTSGrading.Core.Models.Responses;
using Microsoft.AspNetCore.Hosting;

namespace IELTSGrading.API.Demo.Services;

/// <summary>
/// Service để lưu và đọc grading results từ file system
/// </summary>
public class GradingResultStorageService
{
    private const string Task1Folder = "writing-task-1";
    private const string Task2Folder = "writing-task-2";

    private readonly string _storageDirectory;
    private readonly string _task1Directory;
    private readonly string _task2Directory;
    private readonly ILogger<GradingResultStorageService> _logger;
    private readonly JsonSerializerOptions _jsonOptions;

    public GradingResultStorageService(IWebHostEnvironment environment, ILogger<GradingResultStorageService> logger)
    {
        _logger = logger;
        _storageDirectory = Path.Combine(environment.ContentRootPath, "grading-results");
        _task1Directory = Path.Combine(_storageDirectory, Task1Folder);
        _task2Directory = Path.Combine(_storageDirectory, Task2Folder);
        
        EnsureDirectoryExists(_storageDirectory);
        EnsureDirectoryExists(_task1Directory);
        EnsureDirectoryExists(_task2Directory);

        _jsonOptions = new JsonSerializerOptions
        {
            WriteIndented = true,
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase
        };
    }

    /// <summary>
    /// Lưu grading response vào file, hỗ trợ lưu thêm assets (ví dụ ảnh Task 1)
    /// </summary>
    public async Task<GradingResultSaveResult> SaveGradingResultAsync(
        GradingResponseV2 response,
        string taskType = Task2Folder,
        IEnumerable<FileSaveDescriptor>? additionalFiles = null)
    {
        var id = Guid.NewGuid().ToString();
        var targetDirectory = GetTaskDirectory(taskType);
        EnsureDirectoryExists(targetDirectory);

        var savedAssetPaths = new List<string>();
        if (additionalFiles != null)
        {
            savedAssetPaths = await SaveAdditionalFilesAsync(targetDirectory, id, additionalFiles);
            response.ImageUrls = savedAssetPaths;
        }

        var metadata = new GradingResultMetadata
        {
            Id = id,
            CreatedAt = DateTime.UtcNow,
            OverallScore = response.Overall.Scores.Overall,
            Prompt = response.Prompt,
            ProcessingTime = response.ProcessingTime,
            Timestamp = response.Timestamp,
            TaskType = taskType
        };

        var resultToSave = new GradingResultWithMetadata
        {
            Metadata = metadata,
            Response = response
        };

        var filePath = Path.Combine(targetDirectory, $"{id}.json");
        var json = JsonSerializer.Serialize(resultToSave, _jsonOptions);
        await File.WriteAllTextAsync(filePath, json);

        _logger.LogInformation("Saved grading result with ID: {Id} to {FilePath}", id, filePath);

        return new GradingResultSaveResult
        {
            Id = id,
            TaskType = taskType,
            AssetRelativePaths = savedAssetPaths
        };
    }

    /// <summary>
    /// Lấy grading result theo ID (tự động tìm trong các thư mục task)
    /// </summary>
    public async Task<GradingResultWithMetadata?> GetGradingResultAsync(string id)
    {
        foreach (var directory in GetAllTaskDirectories())
        {
            var filePath = Path.Combine(directory, $"{id}.json");
            if (!File.Exists(filePath))
            {
                continue;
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

        _logger.LogWarning("Grading result not found: {Id}", id);
        return null;
    }

    /// <summary>
    /// Lấy danh sách grading results với pagination
    /// </summary>
    public async Task<GradingResultListResponse> ListGradingResultsAsync(
        int page = 1,
        int pageSize = 20,
        string? taskType = null)
    {
        if (page < 1) page = 1;
        if (pageSize < 1 || pageSize > 100) pageSize = 20;

        var directories = GetDirectoriesForList(taskType);
        var files = directories
            .Where(Directory.Exists)
            .SelectMany(dir => Directory.GetFiles(dir, "*.json"))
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
                        ProcessingTime = result.Metadata.ProcessingTime,
                        TaskType = result.Metadata.TaskType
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

    private static void EnsureDirectoryExists(string path)
    {
        if (!Directory.Exists(path))
        {
            Directory.CreateDirectory(path);
        }
    }

    private string GetTaskDirectory(string taskType)
    {
        return taskType switch
        {
            Task1Folder => _task1Directory,
            Task2Folder => _task2Directory,
            _ => _task2Directory
        };
    }

    private IEnumerable<string> GetAllTaskDirectories()
    {
        yield return _storageDirectory;
        yield return _task2Directory;
        yield return _task1Directory;
    }

    private IEnumerable<string> GetDirectoriesForList(string? taskType)
    {
        if (string.IsNullOrWhiteSpace(taskType))
        {
            return GetAllTaskDirectories();
        }

        if (string.Equals(taskType, Task2Folder, StringComparison.OrdinalIgnoreCase))
        {
            return new[] { _task2Directory, _storageDirectory };
        }

        if (string.Equals(taskType, Task1Folder, StringComparison.OrdinalIgnoreCase))
        {
            return new[] { _task1Directory, _storageDirectory };
        }

        return new[] { GetTaskDirectory(taskType) };
    }

    private async Task<List<string>> SaveAdditionalFilesAsync(
        string baseDirectory,
        string id,
        IEnumerable<FileSaveDescriptor> files)
    {
        var result = new List<string>();
        var assetDirectory = Path.Combine(baseDirectory, id);
        EnsureDirectoryExists(assetDirectory);

        int index = 1;
        foreach (var file in files)
        {
            if (file?.Data == null || file.Data.Length == 0)
            {
                continue;
            }

            var fileName = BuildAssetFileName(file, index++);
            var filePath = Path.Combine(assetDirectory, fileName);
            await File.WriteAllBytesAsync(filePath, file.Data);

            var relativePath = Path.Combine("grading-results", Path.GetFileName(baseDirectory), id, fileName)
                .Replace("\\", "/");
            result.Add(relativePath);

            _logger.LogInformation("Saved additional asset for result {Id}: {Path}", id, filePath);
        }

        return result;
    }

    private static string BuildAssetFileName(FileSaveDescriptor file, int index)
    {
        var extension = GetExtensionFromContentType(file.ContentType) ??
                        Path.GetExtension(file.FileName);

        if (string.IsNullOrWhiteSpace(extension))
        {
            extension = ".bin";
        }

        var baseName = string.IsNullOrWhiteSpace(file.FileName)
            ? $"image_{index}"
            : Path.GetFileNameWithoutExtension(file.FileName);

        var sanitizedBaseName = SanitizeFileName(baseName);
        return $"{sanitizedBaseName}{extension}";
    }

    private static string SanitizeFileName(string input)
    {
        var invalidChars = Path.GetInvalidFileNameChars();
        var sanitized = new string(input.Select(ch => invalidChars.Contains(ch) ? '_' : ch).ToArray());
        return string.IsNullOrWhiteSpace(sanitized) ? "asset" : sanitized;
    }

    private static string? GetExtensionFromContentType(string? contentType)
    {
        return contentType?.ToLowerInvariant() switch
        {
            "image/png" => ".png",
            "image/jpeg" or "image/jpg" => ".jpg",
            "image/webp" => ".webp",
            "image/gif" => ".gif",
            _ => null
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
    public string TaskType { get; set; } = "writing-task-2";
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
    public string TaskType { get; set; } = "writing-task-2";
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

public class FileSaveDescriptor
{
    public string FileName { get; init; } = string.Empty;
    public byte[] Data { get; init; } = Array.Empty<byte>();
    public string ContentType { get; init; } = "application/octet-stream";
}

public class GradingResultSaveResult
{
    public string Id { get; init; } = string.Empty;
    public string TaskType { get; init; } = "writing-task-2";
    public List<string> AssetRelativePaths { get; init; } = new();
}

