import { useMemo } from "react";
import { Issue, CriterionKey } from "../types";
import { TAB_CRITERIA_MAP, TYPE_MAPPING, DEFAULT_TYPE_BY_TAB } from "../constants";
import { useSentenceRange } from "./useSentenceRange";
import { getQualitySeverity } from "@/constants/qualityLevels";

/**
 * Find position of a phrase within a sentence and map to essay position
 */
const findPhrasePosition = (
  phrase: string,
  sentenceText: string,
  sentenceStart: number,
  sentenceEnd: number
): { start: number; end: number } | null => {
  if (!phrase || !sentenceText) return null;

  // Try exact match first
  const exactIndex = sentenceText.indexOf(phrase);
  if (exactIndex !== -1) {
    return {
      start: sentenceStart + exactIndex,
      end: sentenceStart + exactIndex + phrase.length,
    };
  }

  // Try case-insensitive match
  const lowerSentence = sentenceText.toLowerCase();
  const lowerPhrase = phrase.toLowerCase();
  const caseInsensitiveIndex = lowerSentence.indexOf(lowerPhrase);
  if (caseInsensitiveIndex !== -1) {
    return {
      start: sentenceStart + caseInsensitiveIndex,
      end: sentenceStart + caseInsensitiveIndex + phrase.length,
    };
  }

  // Try flexible regex match (handle whitespace variations)
  try {
    const escapeRegex = (str: string) =>
      str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const flexiblePattern = phrase
      .trim()
      .split(/\s+/)
      .map((segment) => escapeRegex(segment))
      .join("\\s+");
    if (flexiblePattern.length > 0) {
      const regex = new RegExp(flexiblePattern, "i");
      const match = regex.exec(sentenceText);
      if (match) {
        return {
          start: sentenceStart + match.index,
          end: sentenceStart + match.index + match[0].length,
        };
      }
    }
  } catch (err) {
    console.warn("Failed to build regex for phrase", err);
  }

  return null;
};

/**
 * Extract detailed issues from sentenceAnalysis for Lexical Resource
 */
const extractLexicalIssuesFromSentence = (
  sentence: any,
  sentenceStart: number,
  sentenceEnd: number,
  sentenceText: string,
  activeTab: CriterionKey,
  idx: number
): Issue[] => {
  const issues: Issue[] = [];
  let issueIndex = 0;

  // Extract sentence-level issue using improvedSentence (gạch chân cả câu)
  // Priority: improvedSentence > paraphraseSuggestions
  // When improvedSentence exists, create ONE issue for the entire sentence
  // and DO NOT create issues from paraphraseSuggestions to avoid duplication
  if (sentence.improvedSentence && sentenceStart < sentenceEnd) {
    // Create issue for the entire sentence when improvedSentence exists
    // Use ID format that matches sentence analysis item: sa-lexical-{idx}-{start}-{end}
    issues.push({
      id: `sa-lexical-${idx}-${sentenceStart}-${sentenceEnd}`,
      type: "lexical-resource",
      position: {
        start: sentenceStart,
        end: sentenceEnd,
        text: sentenceText,
      },
      correction: {
        suggestedText: sentence.improvedSentence || "",
        explanation: sentence.explanation || "",
        // Include paraphrase suggestions in alternatives if available
        alternatives: sentence.paraphraseSuggestions?.map((p: any) => p.suggestedPhrase).filter(Boolean) || [],
      },
      metadata: {
        category: sentence.issues && Array.isArray(sentence.issues) && sentence.issues.length > 0
          ? sentence.issues.join(", ")
          : "Sentence Improvement",
        originalSentence: sentence.originalSentence || sentenceText,
        correctedSentence: sentence.improvedSentence,
        canAutoFix: false,
        highlightColor: "",
      },
      severity: getQualitySeverity(sentence.qualityLevel),
      qualityLevel: sentence.qualityLevel,
    });
    // DO NOT extract paraphraseSuggestions when improvedSentence exists
    // Return early to prevent creating duplicate issues
    // Continue to extract wordChoiceErrors and collocationImprovements as they are different types
  } else if (sentence.paraphraseSuggestions && Array.isArray(sentence.paraphraseSuggestions)) {
    // Fallback: Extract paraphrase suggestions if no improvedSentence
    sentence.paraphraseSuggestions.forEach((p: any) => {
      if (p.originalPhrase) {
        const pos = findPhrasePosition(
          p.originalPhrase,
          sentenceText,
          sentenceStart,
          sentenceEnd
        );
        if (pos) {
          issues.push({
            id: `lexical-paraphrase-${idx}-${issueIndex++}`,
            type: "paraphrase",
            position: {
              start: pos.start,
              end: pos.end,
              text: p.originalPhrase,
            },
            correction: {
              suggestedText: p.suggestedPhrase || "",
              explanation: p.explanation || "",
            },
            metadata: {
              category: "Paraphrase Suggestion",
              originalSentence: sentence.originalSentence || sentenceText,
              correctedSentence: p.suggestedPhrase,
              canAutoFix: false,
              highlightColor: "",
            },
            severity: getQualitySeverity(sentence.qualityLevel),
            qualityLevel: sentence.qualityLevel,
          });
        }
      }
    });
  }

  // Extract word choice errors
  if (sentence.wordChoiceErrors && Array.isArray(sentence.wordChoiceErrors)) {
    sentence.wordChoiceErrors.forEach((w: any) => {
      if (w.incorrectWord) {
        const pos = findPhrasePosition(
          w.incorrectWord,
          sentenceText,
          sentenceStart,
          sentenceEnd
        );
        if (pos) {
          issues.push({
            id: `lexical-wordchoice-${idx}-${issueIndex++}`,
            type: "vocabulary",
            position: {
              start: pos.start,
              end: pos.end,
              text: w.incorrectWord,
            },
            correction: {
              suggestedText: w.correctWord || "",
              explanation: w.explanation || "",
            },
            metadata: {
              category: "Word Choice Error",
              originalSentence: sentence.originalSentence || sentenceText,
              correctedSentence: w.correctWord,
              canAutoFix: true,
              highlightColor: "#FFCDD2",
            },
            severity: getQualitySeverity(sentence.qualityLevel),
            qualityLevel: sentence.qualityLevel,
          });
        }
      }
    });
  }

  // Extract collocation improvements
  if (sentence.collocationImprovements && Array.isArray(sentence.collocationImprovements)) {
    sentence.collocationImprovements.forEach((c: any) => {
      if (c.weakCollocation) {
        const pos = findPhrasePosition(
          c.weakCollocation,
          sentenceText,
          sentenceStart,
          sentenceEnd
        );
        if (pos) {
          issues.push({
            id: `lexical-collocation-${idx}-${issueIndex++}`,
            type: "vocabulary",
            position: {
              start: pos.start,
              end: pos.end,
              text: c.weakCollocation,
            },
            correction: {
              suggestedText: c.strongCollocation || "",
              explanation: c.explanation || "",
            },
            metadata: {
              category: "Collocation Improvement",
              originalSentence: sentence.originalSentence || sentenceText,
              correctedSentence: c.strongCollocation,
              canAutoFix: false,
              highlightColor: "",
            },
            severity: getQualitySeverity(sentence.qualityLevel),
            qualityLevel: sentence.qualityLevel,
          });
        }
      }
    });
  }

  sentence.__issuesFromSentenceAnalysis = issues;
  return issues;
};

/**
 * Extract detailed issues from sentenceAnalysis for Grammar Accuracy
 */
const extractGrammarIssuesFromSentence = (
  sentence: any,
  sentenceStart: number,
  sentenceEnd: number,
  sentenceText: string,
  activeTab: CriterionKey,
  idx: number
): Issue[] => {
  const issues: Issue[] = [];
  let issueIndex = 0;

  // Create sentence-level issue first if correctedSentence exists (highlight entire sentence)
  // This is similar to how lexical handles improvedSentence
  if (sentence.correctedSentence && sentenceStart < sentenceEnd) {
    issues.push({
      id: `sa-grammar-${idx}-${sentenceStart}-${sentenceEnd}`,
      type: "grammar-accuracy",
      position: {
        start: sentenceStart,
        end: sentenceEnd,
        text: sentenceText,
      },
      correction: {
        suggestedText: sentence.correctedSentence || "",
        explanation: sentence.explanation || "",
      },
      metadata: {
        category: sentence.errorsFound && Array.isArray(sentence.errorsFound) && sentence.errorsFound.length > 0
          ? sentence.errorsFound.join(", ")
          : "Grammar Correction",
        originalSentence: sentence.originalSentence || sentenceText,
        correctedSentence: sentence.correctedSentence,
        canAutoFix: false,
        highlightColor: "",
      },
      severity: getQualitySeverity(sentence.qualityLevel),
      qualityLevel: sentence.qualityLevel,
    });
  }

  // Extract grammar errors
  if (sentence.grammarErrors && Array.isArray(sentence.grammarErrors)) {
    sentence.grammarErrors.forEach((error: any) => {
      if (error.incorrectForm) {
        const pos = findPhrasePosition(
          error.incorrectForm,
          sentenceText,
          sentenceStart,
          sentenceEnd
        );
        if (pos) {
          issues.push({
            id: `grammar-error-${idx}-${issueIndex++}`,
            type: "grammar-accuracy",
            position: {
              start: pos.start,
              end: pos.end,
              text: error.incorrectForm,
            },
            correction: {
              suggestedText: error.correctForm || "",
              explanation: error.explanation || "",
              rule: error.rule,
              examples: error.additionalExamples || [],
            },
            metadata: {
              category: error.errorType || "Grammar Error",
              originalSentence: error.originalSentence || sentence.originalSentence || sentenceText,
              correctedSentence: error.correctedSentence || error.correctForm,
              canAutoFix: true,
              highlightColor: "#FFCDD2",
            },
            severity: getQualitySeverity(sentence.qualityLevel),
            qualityLevel: sentence.qualityLevel,
          });
        }
      }
    });
  }

  // Extract punctuation errors
  if (sentence.punctuationErrors && Array.isArray(sentence.punctuationErrors)) {
    sentence.punctuationErrors.forEach((punct: any) => {
      // Punctuation errors might not have specific position, use sentence position
      if (sentenceStart < sentenceEnd) {
        issues.push({
          id: `grammar-punctuation-${idx}-${issueIndex++}`,
          type: "grammar-accuracy",
          position: {
            start: sentenceStart,
            end: sentenceEnd,
            text: sentenceText,
          },
          correction: {
            suggestedText: sentence.correctedSentence || "",
            explanation: punct.explanation || "",
          },
          metadata: {
            category: "Punctuation Error",
            originalSentence: sentence.originalSentence || sentenceText,
            correctedSentence: sentence.correctedSentence,
            canAutoFix: true,
            highlightColor: "#FFF9C4",
          },
          severity: getQualitySeverity(sentence.qualityLevel),
          qualityLevel: sentence.qualityLevel,
        });
      }
    });
  }

  // Extract structure improvements
  if (sentence.structureImprovements && Array.isArray(sentence.structureImprovements)) {
    sentence.structureImprovements.forEach((struct: any) => {
      // Structure improvements apply to whole sentence
      if (sentenceStart < sentenceEnd) {
        issues.push({
          id: `grammar-structure-${idx}-${issueIndex++}`,
          type: "grammar-accuracy",
          position: {
            start: sentenceStart,
            end: sentenceEnd,
            text: sentenceText,
          },
          correction: {
            suggestedText: struct.improvedSentence || struct.improvedStructure || "",
            explanation: struct.explanation || "",
          },
          metadata: {
            category: struct.improvementType || "Structure Improvement",
            originalSentence: struct.originalSentence || sentence.originalSentence || sentenceText,
            correctedSentence: struct.improvedSentence || struct.improvedStructure,
            canAutoFix: false,
            highlightColor: "",
          },
          severity: getQualitySeverity(sentence.qualityLevel),
          qualityLevel: sentence.qualityLevel,
        });
      }
    });
  }

  sentence.__issuesFromSentenceAnalysis = issues;
  return issues;
};

export const useFilteredIssues = (
  activeTab: CriterionKey,
  apiResponse: any,
  essayIssues: Issue[],
  criteriaIssues: Issue[],
  currentAnswer: string,
  getSentenceRangeForIssue: (
    issue: any,
    fullText: string
  ) => { start: number; end: number; text: string } | null
) => {
  const normalizeIssuesPositions = useMemo(
    () => (issues: Issue[], fullText: string) => {
      return (issues || [])
        .map((iss) => {
          // For coherence issues, prioritize finding position from originalSentence and correctedSentence
          // This ensures accurate position mapping even if API provides position
          if (iss.metadata?.originalSentence && iss.metadata?.correctedSentence && iss.position?.text) {
            const originalSentence = iss.metadata.originalSentence;
            const phraseToFind = iss.position.text;

            // Find the phrase in originalSentence using word boundary to avoid substring matches
            // Example: "its" should match "its" but not "benefits" or "limits"
            let phraseIndex = -1;

            // First, try word boundary match (most accurate - avoids substring matches)
            try {
              const escapeRegex = (str: string) =>
                str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
              // Use word boundary to match whole words only
              const pattern = `\\b${escapeRegex(phraseToFind)}\\b`;
              const regex = new RegExp(pattern, "i");
              const match = regex.exec(originalSentence);
              if (match) {
                phraseIndex = match.index;
              }
            } catch (err) {
              console.warn("Failed to build regex for phrase", err);
            }

            // Fallback to exact match if word boundary fails (for phrases with spaces or punctuation)
            if (phraseIndex === -1) {
              phraseIndex = originalSentence.indexOf(phraseToFind);
            }

            // Fallback to case-insensitive if exact match fails
            if (phraseIndex === -1) {
              const lowerOriginal = originalSentence.toLowerCase();
              const lowerPhrase = phraseToFind.toLowerCase();
              phraseIndex = lowerOriginal.indexOf(lowerPhrase);
            }

            if (phraseIndex !== -1) {
              // Find the originalSentence in the full essay text
              let sentenceIndex = fullText.indexOf(originalSentence);

              // Try case-insensitive match if exact match fails
              if (sentenceIndex === -1) {
                const lowerFullText = fullText.toLowerCase();
                const lowerOriginal = originalSentence.toLowerCase();
                sentenceIndex = lowerFullText.indexOf(lowerOriginal);
              }

              // Try flexible regex match if still not found
              if (sentenceIndex === -1) {
                try {
                  const escapeRegex = (str: string) =>
                    str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
                  const flexiblePattern = originalSentence
                    .trim()
                    .split(/\s+/)
                    .map((segment) => escapeRegex(segment))
                    .join("\\s+");
                  if (flexiblePattern.length > 0) {
                    const regex = new RegExp(flexiblePattern, "i");
                    const match = regex.exec(fullText);
                    if (match) {
                      sentenceIndex = match.index;
                    }
                  }
                } catch (err) {
                  console.warn("Failed to build regex for originalSentence", err);
                }
              }

              if (sentenceIndex !== -1) {
                return {
                  ...iss,
                  position: {
                    start: sentenceIndex + phraseIndex,
                    end: sentenceIndex + phraseIndex + phraseToFind.length,
                    text: phraseToFind,
                  },
                };
              }
            }
          }

          // Check if existing position is valid (fallback if normalization from originalSentence failed)
          const hasValidPosition =
            iss?.position &&
            typeof iss.position.start === "number" &&
            typeof iss.position.end === "number" &&
            iss.position.end > iss.position.start;
          if (hasValidPosition) return iss;

          // Fallback to sentence range
          const range = getSentenceRangeForIssue(iss, fullText);
          if (!range) return iss;
          return {
            ...iss,
            position: {
              start: range.start,
              end: range.end,
              text: range.text,
            },
          };
        })
        .filter(
          (iss) =>
            iss?.position &&
            typeof iss.position.start === "number" &&
            typeof iss.position.end === "number" &&
            iss.position.end > iss.position.start
        );
    },
    [getSentenceRangeForIssue]
  );

  const getFilteredIssuesForActiveTab = useMemo(() => {
    return () => {
      // For overview, show all issues
      if (activeTab === "overview") {
        const uniqueIssues = new Map();
        essayIssues.forEach((issue) => uniqueIssues.set(issue.id, issue));
        criteriaIssues.forEach((issue) => {
          if (issue.position && !uniqueIssues.has(issue.id)) {
            uniqueIssues.set(issue.id, issue);
          }
        });
        // Normalize to ensure positions where possible
        return normalizeIssuesPositions(
          Array.from(uniqueIssues.values()),
          currentAnswer
        );
      }

      // For specific tabs, get issues from criteriaDetails
      const criteriaKey = TAB_CRITERIA_MAP[activeTab];
      if (!criteriaKey) return [];

      // Get issues from the specific criteria
      const criteriaData = apiResponse?.criteriaDetails?.[criteriaKey];
      const criteriaTabIssues = criteriaData?.issues || [];

      // Combine with essayIssues that match the tab type
      const allowedTypes = TYPE_MAPPING[activeTab] || [];
      const matchingEssayIssues = essayIssues.filter((issue) =>
        allowedTypes.some((type) => issue.type.includes(type))
      );

      // Extract detailed issues from sentenceAnalysis
      const sa = criteriaData?.sentenceAnalysis || [];
      const saIssues: Issue[] = [];

      // Keep reference map so we can sync severity/position back to sentence analysis items
      const sentenceIssueRefs = new Map<string, Issue>();

      sa.forEach((s: any, idx: number) => {
        // Use position from sentenceAnalysis directly to ensure ID format matches
        // This is critical for matching with sentence analysis items in UI
        let start = s?.position?.start;
        let end = s?.position?.end;
        
        // Only try to find position if not provided in sentenceAnalysis
        if (
          typeof start !== "number" ||
          typeof end !== "number" ||
          end <= start
        ) {
          const candidateText =
            (typeof s?.originalSentence === "string" &&
              s.originalSentence) ||
            (typeof s?.position?.text === "string" && s.position.text) ||
            "";
          if (candidateText) {
            const directIndex = currentAnswer.indexOf(candidateText);
            if (directIndex !== -1) {
              start = directIndex;
              end = directIndex + candidateText.length;
            } else {
              const escapeRegex = (str: string) =>
                str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
              const flexiblePattern = candidateText
                .trim()
                .split(/\s+/)
                .map((segment) => escapeRegex(segment))
                .join("\\s+");
              if (flexiblePattern.length > 0) {
                try {
                  const regex = new RegExp(flexiblePattern, "i");
                  const match = regex.exec(currentAnswer);
                  if (match) {
                    start = match.index;
                    end = match.index + match[0].length;
                  }
                } catch (err) {
                  console.warn(
                    "Failed to build regex for sentenceAnalysis",
                    err
                  );
                }
              }
            }
            if (
              (typeof start !== "number" ||
                typeof end !== "number" ||
                end <= start) &&
              candidateText
            ) {
              const derivedRange = getSentenceRangeForIssue(
                {
                  metadata: { originalSentence: candidateText },
                  position: s?.position,
                },
                currentAnswer
              );
              if (derivedRange) {
                start = derivedRange.start;
                end = derivedRange.end;
              }
            }
          }
        }

        if (
          typeof start !== "number" ||
          typeof end !== "number" ||
          end <= start
        ) {
          return; // Skip this sentence if we can't find position
        }

        const sentenceText =
          s?.position?.text ??
          currentAnswer.slice(
            Math.max(0, start),
            Math.min(currentAnswer.length, end)
          );

        // Extract detailed issues based on tab type
        if (activeTab === "lexical") {
          // Extract lexical-specific issues (paraphrase, word choice, collocation)
          // Use position from sentenceAnalysis directly to ensure ID format matches UI
          const lexicalIssues = extractLexicalIssuesFromSentence(
            s,
            start, // Use position from sentenceAnalysis (s?.position?.start/end)
            end,
            sentenceText,
            activeTab,
            idx
          );
          lexicalIssues.forEach((issue) => {
            saIssues.push(issue);
            sentenceIssueRefs.set(issue.id, issue);
          });

          // Also add sentence-level issue if there are issues but no specific ones extracted
          // Note: If improvedSentence exists, extractLexicalIssuesFromSentence already creates the sentence-level issue
          // So this fallback only runs when there's no improvedSentence and no specific issues extracted
          if (lexicalIssues.length === 0 && (s.issues?.length > 0 || s.paraphraseSuggestions?.length > 0)) {
            const fallbackIssue = {
              id: `sa-lexical-${idx}-${start}-${end}`,
              type: DEFAULT_TYPE_BY_TAB[activeTab] || activeTab,
              position: { start, end, text: sentenceText },
              correction: {
                suggestedText: s?.improvedSentence ?? "",
                explanation: s?.explanation ?? "",
              },
              metadata: {
                category: s.issues && Array.isArray(s.issues) && s.issues.length > 0
                  ? s.issues.join(", ")
                  : "Sentence Analysis",
                originalSentence: s?.originalSentence ?? sentenceText,
                correctedSentence: s?.improvedSentence,
                canAutoFix: false,
                highlightColor: "",
              },
              severity: getQualitySeverity(s.qualityLevel),
              qualityLevel: s.qualityLevel,
            };
            saIssues.push(fallbackIssue);
            sentenceIssueRefs.set(fallbackIssue.id, fallbackIssue);
            s.__issuesFromSentenceAnalysis = [fallbackIssue];
          }
        } else if (activeTab === "grammar") {
          // Extract grammar-specific issues (grammar errors, punctuation, structure)
          const grammarIssues = extractGrammarIssuesFromSentence(
            s,
            start,
            end,
            sentenceText,
            activeTab,
            idx
          );
          grammarIssues.forEach((issue) => {
            saIssues.push(issue);
            sentenceIssueRefs.set(issue.id, issue);
          });

          // Also add sentence-level issue if there are errors but no specific ones extracted
          if (grammarIssues.length === 0 && (s.errorsFound?.length > 0 || s.grammarErrors?.length > 0)) {
            const fallbackGrammarIssue = {
              id: `sa-grammar-${idx}-${start}-${end}`,
              type: DEFAULT_TYPE_BY_TAB[activeTab] || activeTab,
              position: { start, end, text: sentenceText },
              correction: {
                suggestedText: s?.correctedSentence ?? "",
                explanation: s?.explanation ?? "",
              },
              metadata: {
                category: "Sentence Analysis",
                originalSentence: s?.originalSentence ?? sentenceText,
                correctedSentence: s?.correctedSentence,
                canAutoFix: false,
                highlightColor: "",
              },
              severity: getQualitySeverity(s.qualityLevel),
              qualityLevel: s.qualityLevel,
            };
            saIssues.push(fallbackGrammarIssue);
            sentenceIssueRefs.set(fallbackGrammarIssue.id, fallbackGrammarIssue);
            s.__issuesFromSentenceAnalysis = [fallbackGrammarIssue];
          }
        } else {
          // For other tabs (task, coherence), create sentence-level issues
          const sentenceLevelIssue = {
            id: `sa-${activeTab}-${idx}-${start}-${end}`,
            type: DEFAULT_TYPE_BY_TAB[activeTab] || activeTab,
            position: { start, end, text: sentenceText },
            correction: {
              suggestedText: s?.improvedSentence ?? s?.correctedSentence ?? "",
              explanation: s?.explanation ?? "",
            },
            metadata: {
              category: "Sentence Analysis",
              originalSentence: s?.originalSentence ?? sentenceText,
              correctedSentence: s?.improvedSentence ?? s?.correctedSentence,
              canAutoFix: false,
              highlightColor: "",
            },
            severity: getQualitySeverity(s.qualityLevel),
            qualityLevel: s.qualityLevel,
          };
          saIssues.push(sentenceLevelIssue);
          sentenceIssueRefs.set(sentenceLevelIssue.id, sentenceLevelIssue);
          s.__issuesFromSentenceAnalysis = [sentenceLevelIssue];
        }
      });

      // Combine and remove duplicates by ID
      // Priority: saIssues > criteriaTabIssues > matchingEssayIssues (saIssues has qualityLevel from sentenceAnalysis)
      const uniqueIssues = new Map<string, Issue>();

      // First, collect all saIssue positions to filter out overlapping essayStructure issues
      const saIssuePositions = new Set<string>();
      saIssues.forEach((saIssue) => {
        if (saIssue.position) {
          // Create a key for this sentence range
          saIssuePositions.add(`${saIssue.position.start}-${saIssue.position.end}`);
        }
      });

      // Filter out essayStructure issues that overlap with saIssues
      // saIssues (sentence-level) take priority over essayStructure issues (phrase-level)
      // When a sentence has an improvedSentence, we want to highlight the entire sentence,
      // not individual phrases from essayStructure
      const filteredEssayIssues = matchingEssayIssues.filter((essayIssue) => {
        if (!essayIssue.position) return true; // Keep issues without position
        
        const essayStart = essayIssue.position.start;
        const essayEnd = essayIssue.position.end;
        
        // Check if this essayStructure issue overlaps with any saIssue
        for (const saIssue of saIssues) {
          if (!saIssue.position) continue;
          
          const saStart = saIssue.position.start;
          const saEnd = saIssue.position.end;
          
          // If saIssue (sentence-level) contains essayStructure issue (phrase-level), exclude it
          // This ensures we highlight the entire sentence when improvedSentence exists
          const isContained = essayStart >= saStart && essayEnd <= saEnd;
          
          // Also check if they overlap at all (even partially)
          // If saIssue is sentence-level (larger range) and essayIssue is phrase-level (smaller range),
          // and they overlap, prefer the sentence-level issue
          const hasOverlap = !(essayEnd <= saStart || essayStart >= saEnd);
          const saIsLarger = (saEnd - saStart) > (essayEnd - essayStart);
          
          // Exclude essayStructure issue if:
          // 1. It's completely contained in saIssue, OR
          // 2. It overlaps with saIssue and saIssue is larger (sentence-level vs phrase-level)
          if (isContained || (hasOverlap && saIsLarger)) {
            return false; // Exclude this essayStructure issue
          }
        }
        
        return true; // Keep this essayStructure issue
      });

      // Add filtered essayStructure issues
      filteredEssayIssues.forEach((issue) => uniqueIssues.set(issue.id, issue));

      // Then, add criteriaTabIssues (may not have qualityLevel)
      criteriaTabIssues.forEach((issue) => {
        if (issue.position && !uniqueIssues.has(issue.id)) {
          uniqueIssues.set(issue.id, issue);
        }
      });

      // Finally, add saIssues (has qualityLevel from sentenceAnalysis)
      // saIssues always take priority and are added last
      saIssues.forEach((saIssue) => {
        if (!saIssue.position) return;
        // Always add saIssue, overwriting any existing issue with same ID
        uniqueIssues.set(saIssue.id, saIssue);
      });

      // Normalize to ensure we can highlight all that have identifiable ranges
      const normalizedIssues = normalizeIssuesPositions(
        Array.from(uniqueIssues.values()),
        currentAnswer
      );

      // Ensure all issues have severity mapped from qualityLevel
      // This is critical for correct highlighting in the essay
      // Priority: qualityLevel > existing severity (qualityLevel is source of truth)
      const severityPriority = ["high", "medium-high", "medium", "low", "very-low"];
      
      const finalIssues = normalizedIssues.map((issue) => {
        let updatedIssue = issue;
        // If issue has qualityLevel, always map severity from it (qualityLevel is source of truth)
        const qualityLevelValue =
          issue.qualityLevel !== undefined && issue.qualityLevel !== null
            ? issue.qualityLevel
            : null;

        if (qualityLevelValue !== null) {
          const severity = getQualitySeverity(qualityLevelValue);
          updatedIssue = {
            ...issue,
            severity, // Override existing severity with mapped value from qualityLevel
          };
        } else if (!issue.severity) {
          updatedIssue = {
            ...issue,
            severity: "medium",
          };
        }

        // Sync severity/position back to original sentence analysis issues
        const originalIssue = sentenceIssueRefs.get(issue.id);
        if (originalIssue) {
          originalIssue.severity = updatedIssue.severity;
          if (updatedIssue.position) {
            originalIssue.position = updatedIssue.position;
          }
        }

        return updatedIssue;
      });

      // Sync worst severity from all issues to sentence analysis items
      // This ensures SentenceAnalysis card shows the same severity as essay highlight
      // when there are multiple issues with the same position
      sa.forEach((sentence: any) => {
        const sentenceStart = sentence?.position?.start;
        const sentenceEnd = sentence?.position?.end;
        
        if (typeof sentenceStart !== "number" || typeof sentenceEnd !== "number" || sentenceEnd <= sentenceStart) {
          return;
        }

        // Find all issues that overlap with this sentence
        const overlappingIssues = finalIssues.filter((issue) => {
          if (!issue.position) return false;
          const issueStart = issue.position.start;
          const issueEnd = issue.position.end;
          // Check for overlap or containment
          return !(issueEnd <= sentenceStart || issueStart >= sentenceEnd);
        });

        if (overlappingIssues.length > 0) {
          // Find the worst severity among overlapping issues
          const worstSeverity = overlappingIssues
            .map((issue) => issue.severity || "medium")
            .sort((a, b) => severityPriority.indexOf(a) - severityPriority.indexOf(b))[0];

          // Update __issuesFromSentenceAnalysis with worst severity
          if (Array.isArray(sentence.__issuesFromSentenceAnalysis)) {
            sentence.__issuesFromSentenceAnalysis.forEach((issue: any) => {
              if (worstSeverity && severityPriority.indexOf(worstSeverity) < severityPriority.indexOf(issue.severity || "medium")) {
                issue.severity = worstSeverity;
              }
            });
          }
        }
      });

      return finalIssues;
    };
  }, [
    activeTab,
    apiResponse,
    essayIssues,
    criteriaIssues,
    currentAnswer,
    getSentenceRangeForIssue,
    normalizeIssuesPositions,
  ]);

  return { getFilteredIssuesForActiveTab };
};

