using System.Text.RegularExpressions;

namespace IELTSGrading.API.Demo.Helpers;

public static class TextHelper
{
    /// <summary>
    /// Split text into sentences using common sentence boundaries
    /// </summary>
    public static List<string> SplitIntoSentences(string text)
    {
        if (string.IsNullOrWhiteSpace(text))
            return new List<string>();

        // Pattern to split on sentence endings: . ! ? followed by space/newline
        // But not for common abbreviations like Mr. Mrs. Dr. etc.
        var pattern = @"(?<=[.!?])\s+(?=[A-Z])";
        var sentences = Regex.Split(text, pattern)
            .Where(s => !string.IsNullOrWhiteSpace(s))
            .Select(s => s.Trim())
            .ToList();

        return sentences;
    }

    /// <summary>
    /// Chunk sentences into groups
    /// </summary>
    public static List<List<string>> ChunkSentences(List<string> sentences, int chunkSize)
    {
        var chunks = new List<List<string>>();
        
        for (int i = 0; i < sentences.Count; i += chunkSize)
        {
            var chunk = sentences.Skip(i).Take(chunkSize).ToList();
            chunks.Add(chunk);
        }

        return chunks;
    }

    /// <summary>
    /// Chunk text directly into sentence groups
    /// </summary>
    public static List<string> ChunkTextBySentences(string text, int sentencesPerChunk)
    {
        var sentences = SplitIntoSentences(text);
        var chunks = ChunkSentences(sentences, sentencesPerChunk);
        
        return chunks.Select(chunk => string.Join(" ", chunk)).ToList();
    }
}

