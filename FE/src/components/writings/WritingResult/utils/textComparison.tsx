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

  // Render diffs
  diffs.forEach((diff) => {
    if (diff.type === "same") {
      result.push(diff.word + " ");
    } else if (diff.type === "removed") {
      result.push(
        <span
          key={`removed-${keyCounter++}`}
          className="text-red-500 line-through bg-red-50 px-1.5 py-0.5 rounded text-sm"
        >
          {diff.word}
        </span>
      );
      result.push(" ");
    } else if (diff.type === "added") {
      result.push(
        <span
          key={`added-${keyCounter++}`}
          className="text-emerald-600 font-medium bg-emerald-50 px-1.5 py-0.5 rounded text-sm border-b-2 border-emerald-300"
        >
          {diff.word}
        </span>
      );
      result.push(" ");
    }
  });

  return result;
};

