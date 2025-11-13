import { useState, useEffect } from "react";
import { Suggestion, Issue } from "../types";

export const useVocabularySuggestions = (
  essayIssues: Issue[]
): Suggestion[] => {
  const [listComment, setListComment] = useState<Suggestion[]>([]);

  useEffect(() => {
    // Extract vocabulary suggestions from essayStructure issues only
    const vocabularySuggestions: Suggestion[] = [];
    // Use stable timestamp to avoid hydration mismatch
    const baseTime = Date.now();
    essayIssues.forEach((issue, index) => {
      if (issue.type === "vocabulary") {
        vocabularySuggestions.push({
          id: issue.id,
          type: "vocabulary",
          text: issue.position.text || "",
          content: issue.correction.explanation || "",
          // Use index-based time instead of random to ensure consistency
          time: baseTime - index * 1000,
        });
      }
    });
    setListComment(vocabularySuggestions);
  }, [essayIssues]);

  return listComment;
};

