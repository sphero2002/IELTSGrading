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

// Issue type with qualityLevel
export type Issue = {
  id: string;
  type: string;
  severity: string;
  qualityLevel: string; // ✅ NEW: poor, low, medium, high, excellent
  position: {
    start: number;
    end: number;
    text: string;
  };
  correction: {
    suggestedText: string;
    alternatives?: string[];
    explanation: string;
    rule?: string;
    examples?: string[];
  };
  metadata: {
    canAutoFix: boolean;
    highlightColor: string;
    category: string;
    originalSentence?: string;
    correctedSentence?: string;
  };
};

// Task Response Analysis with qualityLevel
export type TaskResponseAnalysis = {
  taskPart: string;
  studentResponse: string;
  addressingQuality: string;
  qualityLevel: string; // ✅ NEW: replaces relevanceScore
  originalSentence: string;
  improvedSentence: string;
};

// Coherence Analysis with qualityLevel
export type CoherenceAnalysis = {
  deviceType: string;
  originalUsage: string;
  improvedUsage: string;
  effectivenessLevel: string;
  qualityLevel: string; // ✅ NEW: replaces effectivenessScore
  explanation: string;
};

// Sentence Analysis for Lexical/Grammar
export type SentenceAnalysis = {
  originalSentence: string;
  correctedSentence?: string;
  improvedSentence?: string;
  position?: {
    start: number;
    end: number;
    text: string;
  };
  qualityScore?: number;
  qualityLevel?: string | number; // QualityLevel from BE: "Poor", "Low", "Medium", "High", "Excellent" or 0-4
  explanation?: string;
  paraphraseSuggestions?: Array<{
    originalPhrase: string;
    suggestedPhrase: string;
    explanation?: string;
    alternativeOptions?: string[];
  }>;
  wordChoiceErrors?: Array<{
    incorrectWord: string;
    correctWord: string;
    explanation?: string;
  }>;
  collocationImprovements?: Array<{
    weakCollocation: string;
    strongCollocation: string;
    explanation?: string;
  }>;
  grammarErrors?: Array<{
    explanation: string;
    rule?: string;
  }>;
  structureImprovements?: Array<{
    explanation: string;
  }>;
  punctuationErrors?: Array<{
    explanation: string;
  }>;
  correctionsApplied?: string[];
};

// Criteria Detail type
export type CriteriaDetail = {
  bandScore: number;
  overallFeedback: string;
  strengths: string[];
  weaknesses: string[];
  issues: Issue[];
  stats?: any;
  sentenceAnalysis?: SentenceAnalysis[]; // For lexical and grammar
  detailedAnalysis?: TaskResponseAnalysis[] | CoherenceAnalysis[]; // For task and coherence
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
    overallFeedback: string; // ✅ AI-synthesized feedback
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
        issues: Issue[];
      }>;
    }>;
  };
  criteriaDetails: {
    taskResponse: CriteriaDetail;
    coherenceCohesion: CriteriaDetail;
    lexicalResource: CriteriaDetail;
    grammarAccuracy: CriteriaDetail;
  };
  prompt: string;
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
