using System.IO;
using System.Threading;
using System.Threading.Tasks;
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

    /// <summary>
    /// Validate uploaded image file (Task 1 diagram/photo)
    /// </summary>
    public static bool IsValidImageFile(IFormFile? file, out string? errorMessage)
    {
        errorMessage = null;

        if (file == null || file.Length == 0)
        {
            errorMessage = "Image file is required";
            return false;
        }

        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        var contentType = file.ContentType?.ToLowerInvariant() ?? string.Empty;

        var isImage = extension switch
        {
            ".png" or ".jpg" or ".jpeg" or ".gif" or ".webp" => true,
            _ => false
        };

        if (!isImage && !contentType.StartsWith("image"))
        {
            errorMessage = $"Unsupported image format: {extension}";
            return false;
        }

        const long maxSizeBytes = 5 * 1024 * 1024; // 5MB
        if (file.Length > maxSizeBytes)
        {
            errorMessage = $"Image size exceeds limit ({maxSizeBytes / (1024 * 1024)}MB)";
            return false;
        }

        return true;
    }

    /// <summary>
    /// Read file content into memory (binary)
    /// </summary>
    public static async Task<byte[]> ReadFileBytesAsync(
        IFormFile file,
        CancellationToken cancellationToken = default)
    {
        if (file == null || file.Length == 0)
            throw new ArgumentException("File is empty or null");

        await using var stream = file.OpenReadStream();
        using var memoryStream = new MemoryStream();
        await stream.CopyToAsync(memoryStream, cancellationToken);
        return memoryStream.ToArray();
    }
}

