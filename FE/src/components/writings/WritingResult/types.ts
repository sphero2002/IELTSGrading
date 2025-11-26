import React from "react";

export type CriterionKey =
  | "task"
  | "coherence"
  | "lexical"
  | "grammar"
  | "overview";

export interface CriterionMeta {
  detailKey: string;
  feedbackKey: string;
  label: string;
}

export interface WritingResultProps {
  apiResponse?: any;
  submittedEssay?: string;
  title?: string;
  lessonName?: string;
  testName?: string;
}

export type Suggestion = {
  id: string;
  type: string;
  text: string;
  content: string;
  time: number;
};

export type IssuePosition = {
  start: number;
  end: number;
  text: string;
};

export type IssueCorrection = {
  suggestedText: string;
  alternatives?: string[];
  explanation: string;
  rule?: string;
  examples?: string[];
};

export type IssueMetadata = {
  canAutoFix: boolean;
  highlightColor: string;
  category: string;
  originalSentence?: string;
  correctedSentence?: string;
  bandLevel?: string;
  rule?: string;
  examples?: string[];
};

export type Issue = {
  id: string;
  type: string;
  severity?: string;
  position: IssuePosition;
  correction: IssueCorrection;
  metadata: IssueMetadata;
  // qualityLevel is an enum: 0=Poor, 1=Low, 2=Medium, 3=High, 4=Excellent
  // Can be number (0-4) or string ("Poor", "Low", "Medium", "High", "Excellent")
  qualityLevel?: string | number;
  score?: number;
  source?: string;
  [key: string]: unknown;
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

export type TabDefinition = {
  key: CriterionKey;
  label: string;
  scoreKey: string;
};

export type TooltipPosition = {
  x: number;
  y: number;
};

export type TextDiffToken = string | React.ReactElement;
