using Microsoft.AspNetCore.Http;

namespace IELTSGrading.Shared.Helpers;

/// <summary>
/// Helper for reading uploaded text files
/// </summary>
public static class FileHelper
{
    /// <summary>
    /// Read text content from uploaded .txt file
    /// </summary>
    public static async Task<string> ReadTextFileAsync(
        IFormFile file, 
        CancellationToken cancellationToken = default)
    {
        if (file == null || file.Length == 0)
            throw new ArgumentException("File is empty or null");
        
        // Validate file extension
        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (extension != ".txt")
            throw new ArgumentException($"Only .txt files are allowed. Got: {extension}");
        
        // Read file content with UTF-8 encoding
        using var stream = file.OpenReadStream();
        using var reader = new StreamReader(stream, System.Text.Encoding.UTF8);
        
        var content = await reader.ReadToEndAsync(cancellationToken);
        
        if (string.IsNullOrWhiteSpace(content))
            throw new ArgumentException("File content is empty");
        
        return content.Trim();
    }
    
    /// <summary>
    /// Validate uploaded file
    /// </summary>
    public static bool IsValidTextFile(IFormFile? file, out string? errorMessage)
    {
        errorMessage = null;
        
        if (file == null || file.Length == 0)
        {
            errorMessage = "File is required";
            return false;
        }
        
        // Check extension
        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (extension != ".txt")
        {
            errorMessage = $"Only .txt files are allowed. Got: {extension}";
            return false;
        }
        
        // Optional: Check file size (max 2MB for essays)
        const long maxSizeBytes = 2 * 1024 * 1024; // 2MB
        if (file.Length > maxSizeBytes)
        {
            errorMessage = $"File size exceeds limit ({maxSizeBytes / (1024 * 1024)}MB)";
            return false;
        }
        
        return true;
    }
}

