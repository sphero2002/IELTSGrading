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

// API v1 types
export type WritingGradeResultV1 = {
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
  segmentAnalysis?: Array<{
    segmentType: string;
    content: string;
    quality: string;
    analysis: string;
    strengths: string[];
    issues: string[];
    suggestions: string[];
  }>;
  vocabularySuggestions?: Array<{
    originalWord: string;
    context: string;
    alternatives: Array<{
      word: string;
      meaning: string;
      example: string;
      bandLevel: string;
      collocations: string[];
    }>;
    explanation: string;
  }>;
  processingTime: string;
};

// API v2 types
export type WritingGradeResult = {
  overall: {
    scores: {
      taskResponse: number;
      coherenceCohesion: number;
      lexicalResource: number;
      grammarAccuracy: number;
      overall: number;
    };
    stats: {
      totalIssues: number;
      criticalIssues: number;
      improvementAreas: number;
    };
  };
  criteria: {
    taskResponse: {
      score: number;
      feedback: string;
      chainOfThought: string;
      strengths: string[];
      issues: string[];
      suggestions: string[];
    };
    coherenceCohesion: {
      score: number;
      feedback: string;
      chainOfThought: string;
      strengths: string[];
      issues: string[];
      suggestions: string[];
    };
    lexicalResource: {
      score: number;
      feedback: string;
      chainOfThought: string;
      strengths: string[];
      issues: string[];
      suggestions: string[];
    };
    grammarAccuracy: {
      score: number;
      feedback: string;
      chainOfThought: string;
      strengths: string[];
      issues: string[];
      suggestions: string[];
    };
  };
  segments?: Array<{
    segmentType: string;
    content: string;
    quality: string;
    analysis: string;
    strengths: string[];
    issues: string[];
    suggestions: string[];
  }>;
  vocabulary?: Array<{
    originalWord: string;
    context: string;
    alternatives: Array<{
      word: string;
      meaning: string;
      example: string;
      bandLevel: string;
      collocations: string[];
    }>;
    explanation: string;
  }>;
  processingTime: string;
};

// API v1 function
export async function gradeWritingV1(
  body: WritingGradeRequest
): Promise<WritingGradeResultV1> {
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

  const response = await fetch("http://localhost:5050/api/demo/grade-essay", {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to grade essay");
  }

  return await response.json();
}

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

  const response = await fetch(
    "http://localhost:5050/api/demo/grade-essay-v2",
    {
      method: "POST",
      body: formData,
    }
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to grade essay");
  }

  return await response.json();
}

// Default function (v1 for backward compatibility)
export const gradeWriting = gradeWritingV1;
