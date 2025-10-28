using System.Text.RegularExpressions;

namespace IELTSGrading.API.Demo.Helpers;

public static class TextPositionHelper
{
    /// <summary>
    /// Chia essay thành các đoạn với position information
    /// </summary>
    public static List<ParagraphPosition> GetParagraphPositions(string essay)
    {
        var paragraphs = new List<ParagraphPosition>();
        
        // Split by double newlines hoặc single newlines (flexible)
        var paragraphTexts = essay.Split(new[] { "\r\n\r\n", "\n\n", "\r\n", "\n" }, 
            StringSplitOptions.RemoveEmptyEntries);
        
        int currentPosition = 0;
        
        for (int i = 0; i < paragraphTexts.Length; i++)
        {
            var paragraphText = paragraphTexts[i].Trim();
            if (string.IsNullOrEmpty(paragraphText)) continue;
            
            // Tìm vị trí thực tế của paragraph trong essay gốc
            var actualStart = essay.IndexOf(paragraphText, currentPosition);
            if (actualStart == -1) actualStart = currentPosition;
            
            var paragraph = new ParagraphPosition
            {
                Index = i,
                Text = paragraphText,
                StartPosition = actualStart,
                EndPosition = actualStart + paragraphText.Length,
                Type = DetermineParagraphType(i, paragraphTexts.Length),
                Sentences = GetSentencePositions(paragraphText, actualStart)
            };
            
            paragraphs.Add(paragraph);
            currentPosition = paragraph.EndPosition;
        }
        
        return paragraphs;
    }
    
    /// <summary>
    /// Chia đoạn văn thành các câu với position information
    /// </summary>
    public static List<SentencePosition> GetSentencePositions(string paragraphText, int paragraphStartPosition)
    {
        var sentences = new List<SentencePosition>();
        
        // Regex để tách câu (cải tiến để handle abbreviations)
        var sentencePattern = @"(?<=[.!?])\s+(?=[A-Z])";
        var sentenceTexts = Regex.Split(paragraphText, sentencePattern)
            .Where(s => !string.IsNullOrWhiteSpace(s))
            .ToArray();
        
        int currentPosition = 0;
        
        for (int i = 0; i < sentenceTexts.Length; i++)
        {
            var sentenceText = sentenceTexts[i].Trim();
            if (string.IsNullOrEmpty(sentenceText)) continue;
            
            // Tìm vị trí thực tế của sentence trong paragraph
            var relativeStart = paragraphText.IndexOf(sentenceText, currentPosition);
            if (relativeStart == -1) relativeStart = currentPosition;
            
            var sentence = new SentencePosition
            {
                Index = i,
                Text = sentenceText,
                StartPosition = paragraphStartPosition + relativeStart,
                EndPosition = paragraphStartPosition + relativeStart + sentenceText.Length,
                RelativeStartInParagraph = relativeStart,
                RelativeEndInParagraph = relativeStart + sentenceText.Length
            };
            
            sentences.Add(sentence);
            currentPosition = relativeStart + sentenceText.Length;
        }
        
        return sentences;
    }
    
    /// <summary>
    /// Tìm sentence chứa text cụ thể
    /// </summary>
    public static SentencePosition? FindSentenceContaining(List<ParagraphPosition> paragraphs, string targetText)
    {
        foreach (var paragraph in paragraphs)
        {
            foreach (var sentence in paragraph.Sentences)
            {
                if (sentence.Text.Contains(targetText, StringComparison.OrdinalIgnoreCase))
                {
                    return sentence;
                }
            }
        }
        return null;
    }
    
    /// <summary>
    /// Tìm vị trí của word/phrase trong sentence
    /// </summary>
    public static WordPosition? FindWordPosition(SentencePosition sentence, string word)
    {
        // Validate inputs to prevent null reference exceptions
        if (sentence == null || string.IsNullOrEmpty(sentence.Text) || string.IsNullOrEmpty(word))
        {
            return null;
        }
        
        var index = sentence.Text.IndexOf(word, StringComparison.OrdinalIgnoreCase);
        if (index == -1) return null;
        
        return new WordPosition
        {
            Word = word,
            StartPosition = sentence.StartPosition + index,
            EndPosition = sentence.StartPosition + index + word.Length,
            RelativeStartInSentence = index,
            RelativeEndInSentence = index + word.Length
        };
    }
    
    /// <summary>
    /// Xác định loại đoạn văn
    /// </summary>
    private static string DetermineParagraphType(int index, int totalParagraphs)
    {
        if (index == 0) return "introduction";
        if (index == totalParagraphs - 1) return "conclusion";
        return "body";
    }
}

/// <summary>
/// Thông tin vị trí của đoạn văn
/// </summary>
public class ParagraphPosition
{
    public int Index { get; set; }
    public required string Text { get; set; }
    public int StartPosition { get; set; }
    public int EndPosition { get; set; }
    public required string Type { get; set; } // introduction, body, conclusion
    public List<SentencePosition> Sentences { get; set; } = new();
}

/// <summary>
/// Thông tin vị trí của câu
/// </summary>
public class SentencePosition
{
    public int Index { get; set; }
    public required string Text { get; set; }
    public int StartPosition { get; set; } // Vị trí trong toàn bộ essay
    public int EndPosition { get; set; }
    public int RelativeStartInParagraph { get; set; } // Vị trí trong đoạn
    public int RelativeEndInParagraph { get; set; }
}

/// <summary>
/// Thông tin vị trí của từ/cụm từ
/// </summary>
public class WordPosition
{
    public required string Word { get; set; }
    public int StartPosition { get; set; } // Vị trí trong toàn bộ essay
    public int EndPosition { get; set; }
    public int RelativeStartInSentence { get; set; } // Vị trí trong câu
    public int RelativeEndInSentence { get; set; }
}
