import React from "react";
import { TextDiffToken } from "../types";

export const renderTextComparison = (
  originalText: string,
  suggestedText: string
): TextDiffToken[] => {
  // Improved diff algorithm using LCS (Longest Common Subsequence)
  const originalWords = originalText.split(/\s+/).filter((w) => w.length > 0);
  const suggestedWords = suggestedText
    .split(/\s+/)
    .filter((w) => w.length > 0);

  // Build LCS matrix
  const m = originalWords.length;
  const n = suggestedWords.length;
  const lcs: number[][] = Array(m + 1)
    .fill(null)
    .map(() => Array(n + 1).fill(0));

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (originalWords[i - 1] === suggestedWords[j - 1]) {
        lcs[i][j] = lcs[i - 1][j - 1] + 1;
      } else {
        lcs[i][j] = Math.max(lcs[i - 1][j], lcs[i][j - 1]);
      }
    }
  }

  // Backtrack to build diff
  const result: TextDiffToken[] = [];
  let i = m;
  let j = n;
  let keyCounter = 0;

  const diffs: Array<{
    type: "same" | "removed" | "added";
    word: string;
    index: number;
  }> = [];

  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && originalWords[i - 1] === suggestedWords[j - 1]) {
      diffs.unshift({
        type: "same",
        word: originalWords[i - 1],
        index: i - 1,
      });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || lcs[i][j - 1] >= lcs[i - 1][j])) {
      diffs.unshift({
        type: "added",
        word: suggestedWords[j - 1],
        index: j - 1,
      });
      j--;
    } else if (i > 0) {
      diffs.unshift({
        type: "removed",
        word: originalWords[i - 1],
        index: i - 1,
      });
      i--;
    }
  }

  // Render diffs - group consecutive same-type diffs together
  let diffIndex = 0;
  while (diffIndex < diffs.length) {
    const diff = diffs[diffIndex];
    
    if (diff.type === "same") {
      result.push(diff.word + " ");
      diffIndex++;
    } else if (diff.type === "removed") {
      // Group consecutive removed words
      const removedWords: string[] = [];
      while (diffIndex < diffs.length && diffs[diffIndex].type === "removed") {
        removedWords.push(diffs[diffIndex].word);
        diffIndex++;
      }
      result.push(
        <span
          key={`removed-${keyCounter++}`}
          className="text-red-500 line-through text-base font-normal"
        >
          {removedWords.join(" ")}
        </span>
      );
      result.push(" ");
    } else if (diff.type === "added") {
      // Group consecutive added words
      const addedWords: string[] = [];
      while (diffIndex < diffs.length && diffs[diffIndex].type === "added") {
        addedWords.push(diffs[diffIndex].word);
        diffIndex++;
      }
      result.push(
        <span
          key={`added-${keyCounter++}`}
          className="text-emerald-600 font-normal text-base"
        >
          {addedWords.join(" ")}
        </span>
      );
      result.push(" ");
    }
  }

  return result;
};

