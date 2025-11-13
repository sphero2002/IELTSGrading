import { CriterionKey, CriterionMeta, TabDefinition } from "./types";

export const CRITERIA_META: Record<CriterionKey, CriterionMeta> = {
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
  { key: "lexical", label: "Lexical" },
  { key: "grammar", label: "Grammar" },
  { key: "task", label: "Task" },
  { key: "coherence", label: "Coherence & Cohesion" },
];

export const TAB_CRITERIA_MAP: Record<CriterionKey, string> = {
  task: "taskResponse",
  coherence: "coherenceCohesion",
  lexical: "lexicalResource",
  grammar: "grammarAccuracy",
};

export const TYPE_MAPPING: Record<CriterionKey, string[]> = {
  task: ["task-response"],
  coherence: ["coherence-cohesion", "coherence"],
  lexical: ["vocabulary", "lexical-resource", "paraphrase"],
  grammar: ["grammar-accuracy", "grammar"],
};

export const DEFAULT_TYPE_BY_TAB: Record<CriterionKey, string> = {
  lexical: "lexical-resource",
  grammar: "grammar-accuracy",
  task: "task-response",
  coherence: "coherence-cohesion",
};

