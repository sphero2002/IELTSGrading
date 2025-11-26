import { CriterionKey, CriterionMeta, TabDefinition } from "./types";

export const CRITERIA_META: Record<CriterionKey, CriterionMeta> = {
  overview: {
    detailKey: "overall",
    feedbackKey: "overall",
    label: "Overview",
  },
  task: {
    detailKey: "taskResponse",
    feedbackKey: "task-response",
    label: "Task Response",
  },
  coherence: {
    detailKey: "coherenceCohesion",
    feedbackKey: "coherence-cohesion",
    label: "Coherence & Cohesion",
  },
  lexical: {
    detailKey: "lexicalResource",
    feedbackKey: "lexical-resource",
    label: "Lexical Resource",
  },
  grammar: {
    detailKey: "grammarAccuracy",
    feedbackKey: "grammar-accuracy",
    label: "Grammatical Range & Accuracy",
  },
};

export const TABS: TabDefinition[] = [
  { key: "lexical", label: "Lexical", scoreKey: "lexicalResource" },
  { key: "grammar", label: "Grammar", scoreKey: "grammarAccuracy" },
  { key: "task", label: "Task", scoreKey: "taskResponse" },
  {
    key: "coherence",
    label: "Coherence & Cohesion",
    scoreKey: "coherenceCohesion",
  },
];

export const TAB_CRITERIA_MAP: Record<CriterionKey, string> = {
  overview: "overall",
  task: "taskResponse",
  coherence: "coherenceCohesion",
  lexical: "lexicalResource",
  grammar: "grammarAccuracy",
};

export const TYPE_MAPPING: Record<CriterionKey, string[]> = {
  overview: ["overall"],
  task: ["task-response"],
  coherence: ["coherence-cohesion", "coherence"],
  lexical: ["vocabulary", "lexical-resource", "paraphrase"],
  grammar: ["grammar-accuracy", "grammar"],
};

export const DEFAULT_TYPE_BY_TAB: Record<CriterionKey, string> = {
  overview: "overall",
  lexical: "lexical-resource",
  grammar: "grammar-accuracy",
  task: "task-response",
  coherence: "coherence-cohesion",
};
