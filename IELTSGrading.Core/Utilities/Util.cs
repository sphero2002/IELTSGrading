using IELTSGrading.Core.Models.Enums;
using IELTSGrading.Core.Models.Responses;

namespace IELTSGrading.Core.Utilities
{
    public class Util
    {
        /// <summary>
        /// Get standardized language name from enum
        /// </summary>
        public static string GetLanguageName(FeedbackLanguage language)
        {
            return language == FeedbackLanguage.English ? "English" : "Vietnamese";
        }

        /// <summary>
        /// Find position of sentence in essay text
        /// </summary>
        public static PositionDto FindSentencePosition(string essayText, string sentence)
        {
            if (string.IsNullOrEmpty(essayText) || string.IsNullOrEmpty(sentence))
            {
                return new PositionDto
                {
                    Start = 0,
                    End = sentence?.Length ?? 0,
                    Text = sentence ?? ""
                };
            }

            // Clean both texts for better matching
            var cleanEssay = CleanTextForMatching(essayText);
            var cleanSentence = CleanTextForMatching(sentence);

            // Try exact match first
            var index = cleanEssay.IndexOf(cleanSentence, StringComparison.OrdinalIgnoreCase);

            if (index >= 0)
            {
                // Map back to original text positions
                var originalStart = MapCleanPositionToOriginal(essayText, index);
                var originalEnd = MapCleanPositionToOriginal(essayText, index + cleanSentence.Length);

                return new PositionDto
                {
                    Start = originalStart,
                    End = originalEnd,
                    Text = sentence
                };
            }

            // If exact match fails, try similarity matching
            var sentences = essayText.Split(new[] { '.', '!', '?' }, StringSplitOptions.RemoveEmptyEntries);
            var bestMatch = sentences
                .Select((s, i) => new { Sentence = s.Trim(), Index = i, Similarity = CalculateSimilarity(s.Trim(), sentence) })
                .OrderByDescending(x => x.Similarity)
                .FirstOrDefault();

            if (bestMatch != null && bestMatch.Similarity > 0.7)
            {
                var sentenceStart = essayText.IndexOf(bestMatch.Sentence, StringComparison.OrdinalIgnoreCase);
                if (sentenceStart >= 0)
                {
                    return new PositionDto
                    {
                        Start = sentenceStart,
                        End = sentenceStart + bestMatch.Sentence.Length,
                        Text = sentence
                    };
                }
            }

            // Fallback to default position
            return new PositionDto
            {
                Start = 0,
                End = sentence.Length,
                Text = sentence
            };
        }

        /// <summary>
        /// Clean text for matching by removing punctuation and extra spaces
        /// </summary>
        public static string CleanTextForMatching(string text)
        {
            if (string.IsNullOrEmpty(text)) return string.Empty;

            // Remove punctuation and normalize spaces
            var cleaned = System.Text.RegularExpressions.Regex.Replace(text, @"[^\w\s]", "");
            cleaned = System.Text.RegularExpressions.Regex.Replace(cleaned, @"\s+", " ");

            return cleaned.Trim().ToLowerInvariant();
        }

        /// <summary>
        /// Map position from cleaned text back to original text
        /// </summary>
        public static int MapCleanPositionToOriginal(string originalText, int cleanPosition)
        {
            if (cleanPosition <= 0) return 0;
            if (cleanPosition >= originalText.Length) return originalText.Length;

            // Simple approximation - in real implementation, you'd need more sophisticated mapping
            var ratio = (double)cleanPosition / CleanTextForMatching(originalText).Length;
            return Math.Min((int)(ratio * originalText.Length), originalText.Length);
        }

        /// <summary>
        /// Calculate similarity between two strings
        /// </summary>
        public static double CalculateSimilarity(string text1, string text2)
        {
            if (string.IsNullOrEmpty(text1) || string.IsNullOrEmpty(text2)) return 0;

            var words1 = text1.ToLowerInvariant().Split(' ', StringSplitOptions.RemoveEmptyEntries);
            var words2 = text2.ToLowerInvariant().Split(' ', StringSplitOptions.RemoveEmptyEntries);

            var commonWords = words1.Intersect(words2).Count();
            var totalWords = Math.Max(words1.Length, words2.Length);

            return totalWords > 0 ? (double)commonWords / totalWords : 0;
        }
        public static string BuildPromptFromTemplate(string template, string essayPrompt, string essay, string language)
        {
            return template
                .Replace("{prompt}", essayPrompt)
                .Replace("{essay}", essay)
                .Replace("{language}", language);
        }
    }
}
