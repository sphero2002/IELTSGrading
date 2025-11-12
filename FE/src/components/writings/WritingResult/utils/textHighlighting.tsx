import React from "react";
import { Issue } from "../types";
import { getQualitySeverity } from "@/constants/qualityLevels";

export const highlightTextWithIssues = (
  text: string,
  issues: Issue[],
  selectedIssueId: string | null
): (string | React.ReactElement)[] => {
  if (!issues || issues.length === 0) return [text];

  // Map severity to priority (higher number = more severe)
  const getSeverityPriority = (severity: string): number => {
    switch (severity) {
      case "high": return 5;
      case "medium-high": return 4;
      case "medium": return 3;
      case "low": return 2;
      case "very-low": return 1;
      default: return 0;
    }
  };

  // Group overlapping issues and keep only the one with highest severity
  const processedIssues: Issue[] = [];
  const sortedIssues = [...issues].sort((a, b) => {
    // Sort by start position, then by end position
    if (a.position.start !== b.position.start) {
      return a.position.start - b.position.start;
    }
    return a.position.end - b.position.end;
  });

  sortedIssues.forEach((issue) => {
    // Get severity for this issue
    const qualityLevelValue =
      issue.qualityLevel !== undefined && issue.qualityLevel !== null
        ? issue.qualityLevel
        : null;
    const severity = qualityLevelValue !== null 
      ? getQualitySeverity(qualityLevelValue)
      : (issue.severity || "medium");
    const severityPriority = getSeverityPriority(severity);

    // Check if this issue overlaps with any processed issue
    const overlappingIndex = processedIssues.findIndex((processed) => {
      const { start: pStart, end: pEnd } = processed.position;
      const { start: iStart, end: iEnd } = issue.position;
      // Check if positions overlap
      return !(iEnd <= pStart || iStart >= pEnd);
    });

    if (overlappingIndex >= 0) {
      // There's an overlapping issue - compare severities
      const overlapping = processedIssues[overlappingIndex];
      const overlappingQualityLevel =
        overlapping.qualityLevel !== undefined && overlapping.qualityLevel !== null
          ? overlapping.qualityLevel
          : null;
      const overlappingSeverity = overlappingQualityLevel !== null
        ? getQualitySeverity(overlappingQualityLevel)
        : (overlapping.severity || "medium");
      const overlappingPriority = getSeverityPriority(overlappingSeverity);

      // Keep the issue with higher severity (more severe)
      if (severityPriority > overlappingPriority) {
        processedIssues[overlappingIndex] = issue;
      }
      // If same severity, prefer the one with lower qualityLevel (worse quality)
      else if (severityPriority === overlappingPriority) {
        const issueQL = qualityLevelValue !== null ? Number(qualityLevelValue) : 999;
        const overlappingQL = overlappingQualityLevel !== null ? Number(overlappingQualityLevel) : 999;
        if (issueQL < overlappingQL) {
          processedIssues[overlappingIndex] = issue;
        }
      }
    } else {
      // No overlap, add this issue
      processedIssues.push(issue);
    }
  });

  // Sort processed issues by position
  const sortedProcessedIssues = processedIssues.sort((a, b) => {
    if (a.position.start !== b.position.start) {
      return a.position.start - b.position.start;
    }
    return a.position.end - b.position.end;
  });

  const result: (string | React.ReactElement)[] = [];
  let lastIndex = 0;

  sortedProcessedIssues.forEach((issue, index) => {
    const { start, end } = issue.position;

    // Skip if this issue is completely within a previously processed issue
    if (start < lastIndex && end <= lastIndex) {
      return;
    }

    // Add text before this issue
    if (start > lastIndex) {
      result.push(text.slice(lastIndex, start));
    }

    // Extract the text from the issue position
    const issueText = text.slice(Math.max(start, lastIndex), end);

    // Get qualityLevel - handle 0 as valid value (not falsy)
    // qualityLevel is an enum: 0=Poor, 1=Low, 2=Medium, 3=High, 4=Excellent
    // Priority: qualityLevel > existing severity (qualityLevel is source of truth)
    const qualityLevelValue =
      issue.qualityLevel !== undefined && issue.qualityLevel !== null
        ? issue.qualityLevel
        : null;
    
    // If issue has qualityLevel, always map severity from it (qualityLevel is source of truth)
    // This ensures qualityLevel = 0 (Poor) always maps to "high" severity (red color)
    const severity = qualityLevelValue !== null 
      ? getQualitySeverity(qualityLevelValue)
      : (issue.severity || "medium");
    const highlightColor = issue?.metadata?.highlightColor;

    // Map severity to border color for highlighting
    // High severity = red, Medium-high = orange, Medium = yellow, Low = green, Very-low = blue
    const severityColorClass =
      severity === "high"
        ? "border-red-500"
        : severity === "medium-high"
        ? "border-orange-500"
        : severity === "medium"
        ? "border-yellow-500"
        : severity === "low"
        ? "border-green-500"
        : severity === "very-low"
        ? "border-blue-500"
        : "border-gray-400"; // fallback

    const isSelected = selectedIssueId === issue.id;
    // Only honor highlightColor if severity is not provided; otherwise use severity color for consistency
    const useHighlightColor = !!highlightColor && !issue.severity;

    // Determine border color - use severity color unless highlightColor is specified
    const borderColor = useHighlightColor 
      ? highlightColor 
      : severityColorClass.includes("red") 
        ? "#EF4444" // red-500
        : severityColorClass.includes("orange") 
          ? "#F97316" // orange-500
          : severityColorClass.includes("yellow") 
            ? "#EAB308" // yellow-500
            : severityColorClass.includes("green") 
              ? "#22C55E" // green-500
              : severityColorClass.includes("blue") 
                ? "#3B82F6" // blue-500
                : "#9CA3AF"; // gray-400 fallback

    result.push(
      <span
        key={`issue-${issue.id}-${index}`}
        className={`border-b-4 cursor-pointer transition-colors duration-200 ${
          isSelected ? "ring-2 ring-gray-400" : ""
        }`}
        style={{
          borderBottomColor: borderColor,
          borderBottomWidth: "4px",
          borderBottomStyle: "solid",
        }}
        data-issue-id={issue.id}
      >
        {issueText}
      </span>
    );

    lastIndex = Math.max(lastIndex, end);
  });

  if (lastIndex < text.length) {
    result.push(text.slice(lastIndex));
  }

  return result;
};

export const renderTextWithIssuesWithinRange = (
  fullText: string,
  range: { start: number; end: number },
  issues: Issue[],
  selectedIssueId: string | null
): (string | React.ReactElement)[] => {
  const sliceText = fullText.slice(range.start, range.end);
  const intersecting = (issues || [])
    .filter(
      (iss) =>
        iss.position &&
        iss.position.end > range.start &&
        iss.position.start < range.end
    )
    .map((iss) => ({
      ...iss,
      position: {
        ...iss.position,
        start: Math.max(0, iss.position.start - range.start),
        end: Math.min(range.end - range.start, iss.position.end - range.start),
      },
    }));
  return highlightTextWithIssues(sliceText, intersecting, selectedIssueId);
};

