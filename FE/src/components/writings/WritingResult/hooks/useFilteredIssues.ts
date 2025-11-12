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

  // Extract paraphrase suggestions
  if (sentence.paraphraseSuggestions && Array.isArray(sentence.paraphraseSuggestions)) {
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
      
      sa.forEach((s: any, idx: number) => {
        let start = s?.position?.start;
        let end = s?.position?.end;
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
          const lexicalIssues = extractLexicalIssuesFromSentence(
            s,
            start,
            end,
            sentenceText,
            activeTab,
            idx
          );
          saIssues.push(...lexicalIssues);
          
          // Also add sentence-level issue if there are issues but no specific ones extracted
          if (lexicalIssues.length === 0 && (s.issues?.length > 0 || s.paraphraseSuggestions?.length > 0)) {
            saIssues.push({
              id: `sa-lexical-${start}-${end}-${idx}`,
              type: DEFAULT_TYPE_BY_TAB[activeTab] || activeTab,
              position: { start, end, text: sentenceText },
              correction: {
                suggestedText: s?.improvedSentence ?? "",
                explanation: s?.explanation ?? "",
              },
              metadata: {
                category: "Sentence Analysis",
                originalSentence: s?.originalSentence ?? sentenceText,
                correctedSentence: s?.improvedSentence,
                canAutoFix: false,
                highlightColor: "",
              },
              severity: getQualitySeverity(s.qualityLevel),
              qualityLevel: s.qualityLevel,
            });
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
          saIssues.push(...grammarIssues);
          
          // Also add sentence-level issue if there are errors but no specific ones extracted
          if (grammarIssues.length === 0 && (s.errorsFound?.length > 0 || s.grammarErrors?.length > 0)) {
            saIssues.push({
              id: `sa-grammar-${start}-${end}-${idx}`,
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
            });
          }
        } else {
          // For other tabs (task, coherence), create sentence-level issues
          saIssues.push({
            id: `sa-${activeTab}-${start}-${end}-${idx}`,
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
          });
        }
      });

      // Combine and remove duplicates by ID
      // Priority: saIssues > criteriaTabIssues > matchingEssayIssues (saIssues has qualityLevel from sentenceAnalysis)
      const uniqueIssues = new Map<string, Issue>();
      
      // First, add matchingEssayIssues (may not have qualityLevel)
      matchingEssayIssues.forEach((issue) => uniqueIssues.set(issue.id, issue));
      
      // Then, add criteriaTabIssues (may not have qualityLevel)
      criteriaTabIssues.forEach((issue) => {
        if (issue.position && !uniqueIssues.has(issue.id)) {
          uniqueIssues.set(issue.id, issue);
        }
      });
      
      // Finally, add saIssues (has qualityLevel from sentenceAnalysis)
      // If an issue from saIssues has the same position or text as an existing issue, merge qualityLevel
      saIssues.forEach((saIssue) => {
        if (!saIssue.position) return;
        
        // Check if there's an existing issue with the same position, overlapping position, or same text
        const existingIssue = Array.from(uniqueIssues.values()).find(
          (existing) => {
            if (!existing.position) return false;
            
            // Exact position match
            if (existing.position.start === saIssue.position.start && 
                existing.position.end === saIssue.position.end) {
              return true;
            }
            
            // Position within tolerance (5 chars)
            const startDiff = Math.abs(existing.position.start - saIssue.position.start);
            const endDiff = Math.abs(existing.position.end - saIssue.position.end);
            if (startDiff <= 5 && endDiff <= 5) {
              return true;
            }
            
            // Text match (normalize and compare)
            const existingText = existing.position.text?.toLowerCase().trim();
            const saText = saIssue.position.text?.toLowerCase().trim();
            if (existingText && saText && existingText === saText) {
              return true;
            }
            
            return false;
          }
        );
        
        if (existingIssue && existingIssue.id !== saIssue.id) {
          // Merge qualityLevel from saIssue into existing issue
          if (
            saIssue.qualityLevel !== undefined &&
            saIssue.qualityLevel !== null &&
            (existingIssue.qualityLevel === undefined ||
              existingIssue.qualityLevel === null)
          ) {
            const mergedIssue = {
              ...existingIssue,
              qualityLevel: saIssue.qualityLevel,
              severity: getQualitySeverity(saIssue.qualityLevel), // Override severity from qualityLevel
            };
            uniqueIssues.set(existingIssue.id, mergedIssue);
          }
          // Don't add saIssue as separate issue if we merged it
        } else if (!uniqueIssues.has(saIssue.id)) {
          // Add new issue from saIssues if it doesn't exist
          uniqueIssues.set(saIssue.id, saIssue);
        }
      });

      // Normalize to ensure we can highlight all that have identifiable ranges
      const normalizedIssues = normalizeIssuesPositions(
        Array.from(uniqueIssues.values()),
        currentAnswer
      );

      // Ensure all issues have severity mapped from qualityLevel
      // This is critical for correct highlighting in the essay
      // Priority: qualityLevel > existing severity (qualityLevel is source of truth)
      return normalizedIssues.map((issue) => {
        // If issue has qualityLevel, always map severity from it (qualityLevel is source of truth)
        const qualityLevelValue =
          issue.qualityLevel !== undefined && issue.qualityLevel !== null
            ? issue.qualityLevel
            : null;
        
        if (qualityLevelValue !== null) {
          const severity = getQualitySeverity(qualityLevelValue);
          return {
            ...issue,
            severity, // Override existing severity with mapped value from qualityLevel
          };
        }
        
        // If no qualityLevel but has severity, keep it
        if (issue.severity) return issue;
        
        // Otherwise, default to medium
        return {
          ...issue,
          severity: "medium",
        };
      });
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

