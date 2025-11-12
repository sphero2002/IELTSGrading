import { useMemo, useState, useEffect } from "react";
import { Issue } from "../types";

export const useIssues = (apiResponse: any, submittedEssay: string) => {
  const [allIssues, setAllIssues] = useState<Issue[]>([]);
  const [essayIssues, setEssayIssues] = useState<Issue[]>([]);
  const [criteriaIssues, setCriteriaIssues] = useState<Issue[]>([]);

  useEffect(() => {
    if (!apiResponse) return;

    // Extract issues from essayStructure for highlighting
    const essayIssues: Issue[] = [];
    if (apiResponse?.essayStructure?.paragraphs) {
      apiResponse.essayStructure.paragraphs.forEach(
        (paragraph: any, pIndex: number) => {
          paragraph.sentences?.forEach((sentence: any, sIndex: number) => {
            sentence.issues?.forEach((issue: any, iIndex: number) => {
              essayIssues.push({
                ...issue,
                id: issue.id || `${pIndex}-${sIndex}-${iIndex}`,
                paragraphIndex: pIndex,
                sentenceIndex: sIndex,
                issueIndex: iIndex,
              });
            });
          });
        }
      );
    }

    // Extract issues from criteriaDetails for tab display
    const criteriaIssues: Issue[] = [];
    if (apiResponse?.criteriaDetails) {
      Object.keys(apiResponse.criteriaDetails).forEach((criteria) => {
        const criteriaData = apiResponse.criteriaDetails[criteria];
        if (criteriaData?.issues) {
          criteriaData.issues.forEach((issue: any, index: number) => {
            criteriaIssues.push({
              ...issue,
              id: issue.id || `criteria-${criteria}-${index}`,
              source: "criteriaDetails",
              criteria: criteria,
            });
          });
        }
      });
    }

    // Combine both for allIssues (used in tabs)
    setAllIssues([...essayIssues, ...criteriaIssues]);
    setEssayIssues(essayIssues);
    setCriteriaIssues(criteriaIssues);
  }, [apiResponse, submittedEssay]);

  return { allIssues, essayIssues, criteriaIssues };
};

