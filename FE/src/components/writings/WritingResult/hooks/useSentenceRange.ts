import { useMemo, useCallback } from "react";
import { Issue, IssuePosition } from "../types";

const SENTENCE_BOUNDARY_PATTERN = /[\.\!\?\n]/;

export const useSentenceRange = (currentAnswer: string) => {
  const sentenceBoundaryPattern = useMemo(
    () => SENTENCE_BOUNDARY_PATTERN,
    []
  );

  const getSentenceRangeForIssue = useCallback(
    (
      issue: any,
      fullText: string
    ): { start: number; end: number; text: string } | null => {
      if (!issue) return null;
      // Prefer API-provided original sentence when available
      const originalSentence: string | undefined =
        issue?.metadata?.originalSentence;
      if (originalSentence && typeof originalSentence === "string") {
        const idx = fullText.indexOf(originalSentence);
        if (idx !== -1) {
          return {
            start: idx,
            end: idx + originalSentence.length,
            text: originalSentence,
          };
        }
      }
      // Fallback: expand from issue.position using simple punctuation boundaries
      const startPos = Math.max(0, issue?.position?.start ?? 0);
      const endPos = Math.min(
        fullText.length,
        issue?.position?.end ?? startPos
      );
      let s = startPos;
      while (s > 0 && !sentenceBoundaryPattern.test(fullText[s - 1])) {
        s--;
      }
      let e = endPos;
      while (
        e < fullText.length &&
        !sentenceBoundaryPattern.test(fullText[e])
      ) {
        e++;
      }
      const text = fullText.slice(s, e);
      return { start: s, end: e, text };
    },
    [sentenceBoundaryPattern]
  );

  return { getSentenceRangeForIssue };
};

