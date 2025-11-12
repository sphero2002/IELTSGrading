import { Issue } from "../types";

export const getSentenceKey = (
  issue: Issue,
  fullText: string,
  getSentenceRangeForIssue: (
    issue: any,
    fullText: string
  ) => { start: number; end: number; text: string } | null
): string => {
  const r = getSentenceRangeForIssue(issue, fullText);
  if (!r) {
    // Use stable ID instead of random to avoid hydration mismatch
    return issue?.id ?? `issue-${issue.type}-${issue.position?.start ?? 0}-${issue.position?.end ?? 0}`;
  }
  return `${r.start}-${r.end}`;
};

export const mergeIssuesBySentence = (
  issues: Issue[],
  fullText: string,
  getSentenceRangeForIssue: (
    issue: any,
    fullText: string
  ) => { start: number; end: number; text: string } | null
) => {
  const map = new Map<
    string,
    {
      key: string;
      range: { start: number; end: number; text: string } | null;
      issues: Issue[];
    }
  >();
  for (const iss of issues) {
    const key = getSentenceKey(iss, fullText, getSentenceRangeForIssue);
    const existing = map.get(key);
    if (existing) {
      existing.issues.push(iss);
    } else {
      map.set(key, {
        key,
        range: getSentenceRangeForIssue(iss, fullText),
        issues: [iss],
      });
    }
  }
  return Array.from(map.values());
};

