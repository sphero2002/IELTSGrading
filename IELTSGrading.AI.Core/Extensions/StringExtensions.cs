namespace IELTSGrading.AI.Core.Extensions;

public static class StringExtensions
{
    public static int GetWordCount(this string text)
    {
        if (string.IsNullOrWhiteSpace(text))
            return 0;
        
        return text.Split(new[] { ' ', '\n', '\r', '\t' }, 
            StringSplitOptions.RemoveEmptyEntries).Length;
    }
    
    public static decimal RoundToBandScore(this decimal score)
    {
        // Round to nearest 0.5
        return Math.Round(score * 2, MidpointRounding.AwayFromZero) / 2;
    }
}

