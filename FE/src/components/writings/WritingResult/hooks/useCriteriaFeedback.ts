import { useMemo } from "react";
import { CRITERIA_META } from "../constants";
import { CriterionKey } from "../types";

export const useCriteriaFeedback = (apiResponse: any) => {
  const criteriaFeedbackMap = useMemo(() => {
    const map = new Map<string, any>();
    (apiResponse?.overall?.feedbacks || []).forEach((feedback: any) => {
      if (feedback?.criteria) {
        map.set(feedback.criteria, feedback);
      }
    });
    return map;
  }, [apiResponse]);

  const getCriterionBundle = (tabKey: CriterionKey) => {
    const meta = CRITERIA_META[tabKey];
    if (!meta) {
      return { detail: null, feedback: null };
    }
    const detail = apiResponse?.criteriaDetails?.[meta.detailKey] ?? null;
    const feedback = criteriaFeedbackMap.get(meta.feedbackKey) ?? null;
    return { detail, feedback };
  };

  return { criteriaFeedbackMap, getCriterionBundle };
};

