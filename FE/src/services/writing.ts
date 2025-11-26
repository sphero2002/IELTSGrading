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
  /** Number of sentences per chunk for detailed analysis. Default: 3 (reduced to avoid response truncation) */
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

export type SupportingIdea = {
  ideaSummary?: string;
  developmentLevel?: string;
  originalSentence?: string;
  improvedSentence?: string;
  explanation?: string;
  enhancementSuggestions?: string[];
};

export type EvidenceAnalysis = {
  evidenceType?: string;
  originalEvidence?: string;
  improvedEvidence?: string;
  effectiveness?: string;
  explanation?: string;
  alternativeExamples?: string[];
};

export type ParagraphTaskResponse = {
  paragraphIndex?: number;
  paragraphType?: string;
  originalText?: string;
  topicSentence?: string;
  mainClaim?: string;
  taskFulfillment?: string;
  coverageLevel?: string;
  positionAlignment?: string;
  qualityLevel?: string | number;
  supportingIdeas?: SupportingIdea[];
  evidenceAnalysis?: EvidenceAnalysis[];
  missingRequirements?: string[];
  logicalGaps?: string[];
  suggestedImprovements?: string[];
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
  paragraphs?: ParagraphTaskResponse[]; // For task response V2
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
  imageUrls?: string[]; // Optional: for Task 1 images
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
  // Language: 1 = English, 2 = Vietnamese (enum FeedbackLanguage)
  const languageValue = (body.language || "Vietnamese") === "English" ? "1" : "2";
  formData.append("Language", languageValue);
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
  formData.append("SentencesPerChunk", String(body.sentencesPerChunk ?? 3));

  // Use Next.js API route to proxy request (hides backend URL from client)
  const response = await fetch("/api/writing/grade", {
    method: "POST",
    body: formData,
    // Không set timeout để API có thể chạy lâu
    signal: undefined,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || error.error || "Failed to grade essay");
  }

  return await response.json();
}

// Default function (v2)
export const gradeWriting = gradeWritingV2;

// Task 1 request type with images
export type WritingTask1GradeRequest = {
  prompt: string;
  essay: string;
  images: File[]; // At least one image required
  language?: "Vietnamese" | "English";
  includeSegmentAnalysis?: boolean;
  includeVocabularySuggestions?: boolean;
  includeDetailedLexicalAnalysis?: boolean;
  includeDetailedGrammarAnalysis?: boolean;
  includeDetailedTaskResponseAnalysis?: boolean;
  includeDetailedCoherenceAnalysis?: boolean;
  /** Number of sentences per chunk for detailed analysis. Default: 3 (reduced to avoid response truncation) */
  sentencesPerChunk?: number;
};

// API v2 function for Task 1 (with image support)
export async function gradeWritingTask1V2(
  body: WritingTask1GradeRequest
): Promise<WritingGradeResult> {
  // Convert essay text to File object
  const essayBlob = new Blob([body.essay], { type: "text/plain" });
  const essayFile = new File([essayBlob], "essay.txt", { type: "text/plain" });

  const formData = new FormData();
  formData.append("Prompt", body.prompt);
  formData.append("EssayFile", essayFile);
  
  // Append all images
  body.images.forEach((image) => {
    formData.append("Images", image);
  });
  
  // Language: 1 = English, 2 = Vietnamese (enum FeedbackLanguage)
  const languageValue = body.language === "English" ? "1" : "2";
  formData.append("Language", languageValue);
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
  formData.append("SentencesPerChunk", String(body.sentencesPerChunk ?? 3));

  // Use Next.js API route to proxy request (hides backend URL from client)
  const response = await fetch("/api/writing/grade-task1", {
    method: "POST",
    body: formData,
    // Không set timeout để API có thể chạy lâu
    signal: undefined,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || error.error || "Failed to grade essay");
  }

  return await response.json();
}

// Grading Result List Types
export type GradingResultListItem = {
  id: string;
  overallScore: number;
  prompt: string;
  createdAt: string;
  processingTime: string;
};

export type GradingResultListResponse = {
  items: GradingResultListItem[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

// Get list of grading results
export async function getGradingResultsList(
  page: number = 1,
  pageSize: number = 20,
  task?: "writing-task-1" | "writing-task-2"
): Promise<GradingResultListResponse> {
  // Build query string
  const params = new URLSearchParams({
    page: page.toString(),
    pageSize: pageSize.toString(),
  });
  
  if (task) {
    params.append("task", task);
  }

  // Use Next.js API route to proxy request (hides backend URL from client)
  const response = await fetch(
    `/api/writing/results?${params.toString()}`,
    {
      method: "GET",
      headers: {
        accept: "application/json",
      },
    }
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(
      error.message || error.error || "Failed to fetch grading results list"
    );
  }

  return await response.json();
}

// Get specific grading result by ID
export async function getGradingResultById(
  id: string
): Promise<WritingGradeResult> {
  // Use Next.js API route to proxy request (hides backend URL from client)
  const response = await fetch(`/api/writing/results/${id}`, {
    method: "GET",
    headers: {
      accept: "application/json",
    },
  });

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error(`Grading result with ID '${id}' not found`);
    }
    const error = await response.json();
    throw new Error(error.message || error.error || "Failed to fetch grading result");
  }

  return await response.json();
}