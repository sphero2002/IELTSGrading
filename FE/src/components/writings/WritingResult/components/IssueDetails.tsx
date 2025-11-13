import React from "react";
import { Issue } from "../types";
import { getIssueTypeColor } from "@/constants/qualityLevels";
import {
  QualityLevelBadge,
  SeverityBadge,
} from "@/components/ui/quality-level-badge";

interface IssueDetailsProps {
  issue: Issue;
}

export const IssueDetails: React.FC<IssueDetailsProps> = ({ issue }) => {
  if (!issue) return null;

  const hasExamples = (issue?.correction?.examples?.length ?? 0) > 0;
  const hasAlternatives = (issue?.correction?.alternatives?.length ?? 0) > 0;
  const hasMetadataExamples = (issue?.metadata?.examples?.length ?? 0) > 0;
  const hasRule =
    issue?.correction?.rule ||
    issue?.metadata?.rule ||
    issue?.metadata?.bandLevel;

  return (
    <div key={`detail-${issue.id}`} className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <span
          className="text-white px-2 py-0.5 rounded text-xs font-bold"
          style={{ backgroundColor: getIssueTypeColor(issue.type) }}
        >
          {issue.metadata?.category || issue.type}
        </span>
        {issue.qualityLevel && (
          <QualityLevelBadge level={issue.qualityLevel} size="sm" />
        )}
        {issue.severity && (
          <SeverityBadge severity={issue.severity} size="sm" />
        )}
        {issue.metadata?.bandLevel && (
          <span className="text-xs font-semibold text-gray-500">
            Band {issue.metadata.bandLevel}
          </span>
        )}
      </div>

      {issue.correction?.explanation && (
        <div className="text-base text-gray-800 leading-relaxed">
          {issue.correction.explanation}
        </div>
      )}

      {hasRule && (
        <div className="text-sm text-gray-600">
          {issue.correction?.rule && <div>Rule: {issue.correction.rule}</div>}
          {issue.metadata?.rule && (
            <div>Guideline: {issue.metadata.rule}</div>
          )}
        </div>
      )}

      {hasExamples && (
        <div>
          <div className="text-sm font-semibold text-gray-700 mb-2">Examples:</div>
          <ul className="space-y-2">
            {issue.correction?.examples?.map((example: string, idx: number) => (
              <li
                key={`example-${issue.id}-${idx}`}
                className="flex items-start gap-2 text-base text-gray-700"
              >
                <span className="text-gray-400 mt-1.5">•</span>
                <span>{example}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {hasMetadataExamples && (
        <div>
          <div className="text-sm font-semibold text-gray-700 mb-2">
            Reference Examples:
          </div>
          <ul className="space-y-2">
            {issue.metadata?.examples?.map((example: string, idx: number) => (
              <li
                key={`meta-example-${issue.id}-${idx}`}
                className="flex items-start gap-2 text-base text-gray-700"
              >
                <span className="text-gray-400 mt-1.5">•</span>
                <span>{example}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {hasAlternatives && (
        <div>
          <div className="text-sm font-semibold text-gray-700 mb-2">
            Alternatives:
          </div>
          <div className="flex flex-wrap gap-2">
            {issue.correction?.alternatives?.map((alt: string, idx: number) => (
              <span
                key={`alt-${issue.id}-${idx}`}
                className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-sm"
              >
                {alt}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

