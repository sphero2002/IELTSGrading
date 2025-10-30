export type WritingGradeRequest = {
  prompt: string;
  essay: string;
  language?: "Vietnamese" | "English";
  includeSegmentAnalysis?: boolean;
  includeVocabularySuggestions?: boolean;
  includeDetailedLexicalAnalysis?: boolean;
  includeDetailedGrammarAnalysis?: boolean;
  includeDetailedTaskResponseAnalysis?: boolean;
  includeDetailedCoherenceAnalysis?: boolean;
  sentencesPerChunk?: number;
};

// API v2 types (V1 removed)
export type WritingGradeResult = {
  overall: {
    scores: {
      taskResponse: number;
      coherenceCohesion: number;
      lexicalResource: number;
      grammarAccuracy: number;
      overall: number;
    };
    feedbacks: Array<{
      criteria: string;
      title: string;
      chainOfThought: string;
      score: string;
      feedback: string;
    }>;
    stats: {
      totalParagraphs: number;
      totalSentences: number;
      totalWords: number;
      totalIssues: number;
      grammarIssues: number;
      vocabularyIssues: number;
      punctuationIssues: number;
      paraphraseIssues: number;
      highSeverityIssues: number;
      mediumSeverityIssues: number;
      lowSeverityIssues: number;
    };
    overallFeedback: string;
  };
  essayStructure: {
    originalText: string;
    paragraphs: Array<{
      index: number;
      type: string;
      originalText: string;
      improvedText?: string;
      startPosition: number;
      endPosition: number;
      sentences: Array<{
        index: number;
        originalText: string;
        improvedText?: string;
        startPosition: number;
        endPosition: number;
        issues: Array<any>;
      }>;
    }>;
  };
  criteriaDetails: {
    taskResponse: {
      bandScore: number;
      overallFeedback: string;
      strengths: string[];
      weaknesses: string[];
      issues: Array<any>;
      stats: any;
    };
    coherenceCohesion: {
      bandScore: number;
      overallFeedback: string;
      strengths: string[];
      weaknesses: string[];
      issues: Array<any>;
      stats: any;
    };
    lexicalResource: {
      bandScore: number;
      overallFeedback: string;
      strengths: string[];
      weaknesses: string[];
      issues: Array<any>;
      stats: any;
    };
    grammarAccuracy: {
      bandScore: number;
      overallFeedback: string;
      strengths: string[];
      weaknesses: string[];
      issues: Array<any>;
      stats: any;
    };
  };
  processingTime: string;
  timestamp: string;
};

// V1 function removed - only V2 supported

// API v2 function
export async function gradeWritingV2(
  body: WritingGradeRequest
): Promise<WritingGradeResult> {
  // Convert essay text to File object
  const essayBlob = new Blob([body.essay], { type: "text/plain" });
  const essayFile = new File([essayBlob], "essay.txt", { type: "text/plain" });

  const formData = new FormData();
  formData.append("Prompt", body.prompt);
  formData.append("EssayFile", essayFile);
  formData.append("Language", body.language || "Vietnamese");
  formData.append(
    "IncludeSegmentAnalysis",
    String(body.includeSegmentAnalysis ?? true)
  );
  formData.append(
    "IncludeVocabularySuggestions",
    String(body.includeVocabularySuggestions ?? true)
  );
  formData.append(
    "IncludeDetailedLexicalAnalysis",
    String(body.includeDetailedLexicalAnalysis ?? false)
  );
  formData.append(
    "IncludeDetailedGrammarAnalysis",
    String(body.includeDetailedGrammarAnalysis ?? false)
  );
  formData.append(
    "IncludeDetailedTaskResponseAnalysis",
    String(body.includeDetailedTaskResponseAnalysis ?? false)
  );
  formData.append(
    "IncludeDetailedCoherenceAnalysis",
    String(body.includeDetailedCoherenceAnalysis ?? false)
  );
  formData.append("SentencesPerChunk", String(body.sentencesPerChunk ?? 5));

  const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5050";
  const response = await fetch(
    `${apiBaseUrl}/api/demo/grade-essay-v2`,
    {
      method: "POST",
      body: formData,
      // Không set timeout để API có thể chạy lâu
      signal: undefined,
    }
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to grade essay");
  }

  return await response.json();
}

// Default function (v2)
export const gradeWriting = gradeWritingV2;
