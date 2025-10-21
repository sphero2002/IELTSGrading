"use client";

import * as React from "react";
import Image from "next/image";

type Suggestion = {
  id: number | string;
  type?: string;
  text: string;
  content?: string;
  time?: number;
};

export default function WritingResutlDemo({
  currentLayout,
}: {
  currentLayout?: {
    apiResponse?: any;
    title?: string;
    lessonName?: string;
    testName?: string;
    submittedPrompt?: string;
    submittedEssay?: string;
  };
}) {
  const [listComment, setListComment] = React.useState<Suggestion[]>([]);
  const [currentAnswer, setCurrentAnswer] = React.useState<string>("");
  const [showPrompt, setShowPrompt] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState("overview");

  // Extract data from API response
  const [apiResponse, setApiResponse] = React.useState<any>(
    currentLayout?.apiResponse
  );
  const title = currentLayout?.title || "Task 2";
  const lessonName = currentLayout?.lessonName || "IELTS Writing";
  const testName = currentLayout?.testName || "Practice Test";
  const submittedPrompt = currentLayout?.submittedPrompt || "";
  const submittedEssay = currentLayout?.submittedEssay || "";

  // Sync local state if parent passes apiResponse later
  React.useEffect(() => {
    if (currentLayout?.apiResponse) {
      setApiResponse(currentLayout.apiResponse);
    }
  }, [currentLayout?.apiResponse]);

  // Auto-load demo JSON from /public when not provided via props
  React.useEffect(() => {
    if (!apiResponse && typeof window !== "undefined") {
      fetch("/api-response.txt")
        .then((r) => r.text())
        .then((text) => {
          try {
            const parsed = JSON.parse(text);
            setApiResponse(parsed);
          } catch (e) {
            console.error("Failed to parse /api-response.txt as JSON");
          }
        })
        .catch(() => {
          console.warn("Could not load /api-response.txt");
        });
    }
  }, [apiResponse]);

  React.useEffect(() => {
    if (apiResponse) {
      setCurrentAnswer(
        apiResponse?.essayStructure?.originalText || submittedEssay
      );
      // Extract vocabulary suggestions from essayStructure issues
      const vocabularySuggestions: Suggestion[] = [];
      if (apiResponse?.essayStructure?.paragraphs) {
        apiResponse.essayStructure.paragraphs.forEach((paragraph, pIndex) => {
          paragraph.sentences?.forEach((sentence, sIndex) => {
            sentence.issues?.forEach((issue, iIndex) => {
              if (issue.type === "vocabulary") {
                vocabularySuggestions.push({
                  id: `${pIndex}-${sIndex}-${iIndex}`,
                  type: "vocabulary",
                  text: issue.position.text || "",
                  content: issue.correction.explanation || "",
                  time: Date.now() - Math.random() * 10000, // Random time for sorting
                });
              }
            });
          });
        });
      }
      setListComment(vocabularySuggestions);
    }
  }, [apiResponse, submittedEssay]);

  const overallScore = React.useMemo(() => {
    return apiResponse?.overall?.scores?.overall || 6.0;
  }, [apiResponse]);

  const tabs = [
    { key: "overview", label: "Overview" },
    { key: "task", label: "Task" },
    { key: "coherence", label: "C&C" },
    { key: "lexical", label: "Lexical" },
    { key: "grammar", label: "Grammar" },
  ];

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    try {
      // Note: This component is for display only, not for re-grading
      // The actual grading should be done in the form component
      console.log("Update requested but this component is for display only");
    } catch (err) {
      console.error("Update failed", err);
    }
  }

  const donutPct = Math.max(0, Math.min(100, (overallScore / 9) * 100));

  const renderTabContent = () => {
    switch (activeTab) {
      case "overview":
        return (
          <div className="feedback-section">
            <h3>Overall Feedback</h3>
            <div className="feedback-text bg-gray-50 p-4 rounded-lg">
              {apiResponse?.overall?.overallFeedback ||
                "No overall feedback available"}
            </div>
          </div>
        );

      case "task":
        const taskFeedback = apiResponse?.overall?.feedbacks?.find(
          (f) => f.criteria === "task-response"
        );
        return (
          <div>
            <div className="feedback-section">
              <div className="flex justify-between items-center mb-3">
                <h3>Task Response</h3>
                <span className="bg-blue-500 text-white px-3 py-1 rounded-full text-sm font-bold">
                  {taskFeedback?.score || "Band 6.5"}
                </span>
              </div>
              <div className="feedback-text bg-gray-50 p-4 rounded-lg">
                {taskFeedback?.feedback || "No feedback available"}
              </div>
            </div>
            <div className="issues-list mt-4">
              <h4 className="font-semibold mb-3">Issues</h4>
              <div className="space-y-2">
                {apiResponse?.criteriaDetails?.taskResponse?.issues?.map(
                  (issue: any, index: number) => (
                    <div
                      key={index}
                      className="bg-red-50 border-l-4 border-red-500 p-3 rounded"
                    >
                      <div className="flex justify-between items-center mb-2">
                        <span className="bg-red-500 text-white px-2 py-1 rounded text-xs font-bold">
                          {issue.type}
                        </span>
                        <span className="bg-yellow-200 text-yellow-800 px-2 py-1 rounded text-xs font-bold">
                          {issue.severity}
                        </span>
                      </div>
                      <div className="font-bold text-gray-800 mb-1">
                        &ldquo;{issue.position.text}&rdquo;
                      </div>
                      <div className="text-green-600 italic">
                        → &ldquo;{issue.correction.suggestedText}&rdquo;
                      </div>
                      <div className="text-sm text-gray-600 mt-1">
                        {issue.correction.explanation}
                      </div>
                    </div>
                  )
                ) || (
                  <div className="text-center text-gray-500 py-4">
                    No issues found for this criteria
                  </div>
                )}
              </div>
            </div>
          </div>
        );

      case "coherence":
        const coherenceFeedback = apiResponse?.overall?.feedbacks?.find(
          (f) => f.criteria === "coherence-cohesion"
        );
        return (
          <div>
            <div className="feedback-section">
              <div className="flex justify-between items-center mb-3">
                <h3>Coherence & Cohesion</h3>
                <span className="bg-green-500 text-white px-3 py-1 rounded-full text-sm font-bold">
                  {coherenceFeedback?.score || "Band 7.5"}
                </span>
              </div>
              <div className="feedback-text bg-gray-50 p-4 rounded-lg">
                {coherenceFeedback?.feedback || "No feedback available"}
              </div>
            </div>
            <div className="issues-list mt-4">
              <h4 className="font-semibold mb-3">Issues</h4>
              <div className="space-y-2">
                {apiResponse?.criteriaDetails?.coherenceCohesion?.issues?.map(
                  (issue: any, index: number) => (
                    <div
                      key={index}
                      className="bg-green-50 border-l-4 border-green-500 p-3 rounded"
                    >
                      <div className="flex justify-between items-center mb-2">
                        <span className="bg-green-500 text-white px-2 py-1 rounded text-xs font-bold">
                          {issue.type}
                        </span>
                        <span className="bg-yellow-200 text-yellow-800 px-2 py-1 rounded text-xs font-bold">
                          {issue.severity}
                        </span>
                      </div>
                      <div className="font-bold text-gray-800 mb-1">
                        &ldquo;{issue.position.text}&rdquo;
                      </div>
                      <div className="text-green-600 italic">
                        → &ldquo;{issue.correction.suggestedText}&rdquo;
                      </div>
                      <div className="text-sm text-gray-600 mt-1">
                        {issue.correction.explanation}
                      </div>
                    </div>
                  )
                ) || (
                  <div className="text-center text-gray-500 py-4">
                    No issues found for this criteria
                  </div>
                )}
              </div>
            </div>
          </div>
        );

      case "lexical":
        const lexicalFeedback = apiResponse?.overall?.feedbacks?.find(
          (f) => f.criteria === "lexical-resource"
        );
        return (
          <div>
            <div className="feedback-section">
              <div className="flex justify-between items-center mb-3">
                <h3>Lexical Resource</h3>
                <span className="bg-orange-500 text-white px-3 py-1 rounded-full text-sm font-bold">
                  {lexicalFeedback?.score || "Band 6.5"}
                </span>
              </div>
              <div className="feedback-text bg-gray-50 p-4 rounded-lg">
                {lexicalFeedback?.feedback || "No feedback available"}
              </div>
            </div>
            <div className="issues-list mt-4">
              <h4 className="font-semibold mb-3">Issues</h4>
              <div className="space-y-2">
                {apiResponse?.criteriaDetails?.lexicalResource?.issues?.map(
                  (issue: any, index: number) => (
                    <div
                      key={index}
                      className="bg-orange-50 border-l-4 border-orange-500 p-3 rounded"
                    >
                      <div className="flex justify-between items-center mb-2">
                        <span className="bg-orange-500 text-white px-2 py-1 rounded text-xs font-bold">
                          {issue.type}
                        </span>
                        <span className="bg-yellow-200 text-yellow-800 px-2 py-1 rounded text-xs font-bold">
                          {issue.severity}
                        </span>
                      </div>
                      <div className="font-bold text-gray-800 mb-1">
                        &ldquo;{issue.position.text}&rdquo;
                      </div>
                      <div className="text-green-600 italic">
                        → &ldquo;{issue.correction.suggestedText}&rdquo;
                      </div>
                      <div className="text-sm text-gray-600 mt-1">
                        {issue.correction.explanation}
                      </div>
                    </div>
                  )
                ) || (
                  <div className="text-center text-gray-500 py-4">
                    No issues found for this criteria
                  </div>
                )}
              </div>
            </div>
          </div>
        );

      case "grammar":
        const grammarFeedback = apiResponse?.overall?.feedbacks?.find(
          (f) => f.criteria === "grammar-accuracy"
        );
        return (
          <div>
            <div className="feedback-section">
              <div className="flex justify-between items-center mb-3">
                <h3>Grammatical Range & Accuracy</h3>
                <span className="bg-red-500 text-white px-3 py-1 rounded-full text-sm font-bold">
                  {grammarFeedback?.score || "Band 8.0"}
                </span>
              </div>
              <div className="feedback-text bg-gray-50 p-4 rounded-lg">
                {grammarFeedback?.feedback || "No feedback available"}
              </div>
            </div>
            <div className="issues-list mt-4">
              <h4 className="font-semibold mb-3">Issues</h4>
              <div className="space-y-2">
                {apiResponse?.criteriaDetails?.grammarAccuracy?.issues?.map(
                  (issue: any, index: number) => (
                    <div
                      key={index}
                      className="bg-red-50 border-l-4 border-red-500 p-3 rounded"
                    >
                      <div className="flex justify-between items-center mb-2">
                        <span className="bg-red-500 text-white px-2 py-1 rounded text-xs font-bold">
                          {issue.type}
                        </span>
                        <span className="bg-yellow-200 text-yellow-800 px-2 py-1 rounded text-xs font-bold">
                          {issue.severity}
                        </span>
                      </div>
                      <div className="font-bold text-gray-800 mb-1">
                        &ldquo;{issue.position.text}&rdquo;
                      </div>
                      <div className="text-green-600 italic">
                        → &ldquo;{issue.correction.suggestedText}&rdquo;
                      </div>
                      <div className="text-sm text-gray-600 mt-1">
                        {issue.correction.explanation}
                      </div>
                    </div>
                  )
                ) || (
                  <div className="text-center text-gray-500 py-4">
                    No issues found for this criteria
                  </div>
                )}
              </div>
            </div>
          </div>
        );

      default:
        return <div>Select a tab to view analysis</div>;
    }
  };

  return (
    <div className="fixed inset-0 bg-white overflow-auto">
      <div className="p-4 md:p-6">
        <div className="flex items-center gap-2 text-[22px] font-semibold mb-3">
          <span>Writing</span>
          <span>/</span>
          <span>{title}</span>
        </div>

        <form
          onSubmit={handleUpdate}
          className="rounded-xl border border-black/10 bg-white p-4 md:p-6 min-h-[calc(100vh-120px)]"
        >
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                // Trigger back to form by calling parent's back function
                if (typeof window !== "undefined" && window.parent) {
                  window.parent.postMessage({ type: "BACK_TO_FORM" }, "*");
                } else {
                  window.history.back();
                }
              }}
              className="h-[35px] w-[153px] rounded-md bg-[#F3F5F2] text-sm hover:bg-[#E5E7EB] transition-colors"
            >
              ← Quay lại Form
            </button>

            <div className="flex flex-1 justify-center">
              <div className="flex items-center gap-3 rounded-xl bg-[#F3F5F2] px-3 py-2">
                <div
                  className="relative inline-flex h-[42px] w-[42px] items-center justify-center rounded-full"
                  style={{
                    background: `conic-gradient(#158E4B ${donutPct}%, #e5e7eb 0)`,
                  }}
                >
                  <div className="absolute h-[30px] w-[30px] rounded-full bg-white" />
                  <span className="relative text-[12px] font-bold">
                    {overallScore.toFixed(1)}
                  </span>
                </div>
                <div>
                  <div className="text-[12px] font-bold leading-none">
                    Band Score
                  </div>
                  <div className="text-[12px] text-gray-500">Tổng điểm</div>
                </div>
              </div>
            </div>

            <div>
              <button
                type="submit"
                className="h-9 rounded-md bg-[#158E4B] px-4 text-white text-sm"
              >
                Update
              </button>
            </div>
          </div>

          <div className="mt-3 flex items-center gap-3 border-l-4 border-[#158E4B] pl-3 h-[31px]">
            <div className="text-[16px] font-medium">
              {lessonName} - {testName}
            </div>
            {apiResponse?.overall?.stats && (
              <div className="flex items-center gap-4 text-sm text-gray-600">
                <span>Issues: {apiResponse.overall.stats.totalIssues}</span>
                <span>
                  Critical: {apiResponse.overall.stats.highSeverityIssues}
                </span>
                <span>
                  Medium: {apiResponse.overall.stats.mediumSeverityIssues}
                </span>
              </div>
            )}
          </div>

          <div className="mt-3 flex items-center gap-2">
            <div className="text-[16px] font-medium">Đề bài</div>
            <button
              type="button"
              className="h-7 rounded-md bg-[#F3F5F2] px-2 text-sm"
              onClick={() => setShowPrompt((v) => !v)}
            >
              {showPrompt ? "Thu gọn" : "Xem đầy đủ"}
            </button>
          </div>
          {showPrompt && (
            <>
              <div className="mt-2 max-h-[320px] overflow-auto pr-2 text-[16px] font-medium">
                {submittedPrompt ? (
                  <div>{submittedPrompt}</div>
                ) : (
                  <div className="text-gray-500">No prompt</div>
                )}
              </div>
            </>
          )}

          <div className="mt-4 flex flex-col md:flex-row gap-3 md:gap-4 h-[calc(100vh-200px)]">
            {/* Essay Panel - Left Side */}
            <div className="md:w-[60%] rounded-lg border border-gray-300 p-3 h-full overflow-y-auto">
              {/* Scores Overview */}
              <div className="grid grid-cols-5 gap-3 mb-4">
                <div className="bg-blue-500 text-white p-3 rounded-lg text-center">
                  <div className="text-lg font-bold">
                    {apiResponse?.overall?.scores?.taskResponse?.toFixed(1) ||
                      "6.5"}
                  </div>
                  <div className="text-xs">Task Response</div>
                </div>
                <div className="bg-green-500 text-white p-3 rounded-lg text-center">
                  <div className="text-lg font-bold">
                    {apiResponse?.overall?.scores?.coherenceCohesion?.toFixed(
                      1
                    ) || "7.5"}
                  </div>
                  <div className="text-xs">Coherence & Cohesion</div>
                </div>
                <div className="bg-orange-500 text-white p-3 rounded-lg text-center">
                  <div className="text-lg font-bold">
                    {apiResponse?.overall?.scores?.lexicalResource?.toFixed(
                      1
                    ) || "6.5"}
                  </div>
                  <div className="text-xs">Lexical Resource</div>
                </div>
                <div className="bg-red-500 text-white p-3 rounded-lg text-center">
                  <div className="text-lg font-bold">
                    {apiResponse?.overall?.scores?.grammarAccuracy?.toFixed(
                      1
                    ) || "8.0"}
                  </div>
                  <div className="text-xs">Grammar & Accuracy</div>
                </div>
                <div className="bg-purple-500 text-white p-3 rounded-lg text-center">
                  <div className="text-lg font-bold">
                    {overallScore.toFixed(1)}
                  </div>
                  <div className="text-xs">Overall</div>
                </div>
              </div>

              {/* Essay Text */}
              <div className="mb-4">
                <h3 className="font-semibold mb-2">Essay Text</h3>
                <div className="bg-gray-50 p-4 rounded-lg">
                  {apiResponse?.essayStructure?.paragraphs ? (
                    <div className="space-y-4">
                      {apiResponse.essayStructure.paragraphs.map(
                        (paragraph: any, pIndex: number) => (
                          <div
                            key={pIndex}
                            className="border-l-4 border-blue-500 pl-4"
                          >
                            <div className="font-semibold text-sm text-blue-700 mb-2">
                              Paragraph {pIndex + 1} ({paragraph.type})
                            </div>
                            <div className="space-y-2">
                              {paragraph.sentences?.map(
                                (sentence: any, sIndex: number) => (
                                  <div
                                    key={sIndex}
                                    className="border-l-2 border-gray-300 pl-3"
                                  >
                                    <div className="text-xs text-gray-600 mb-1">
                                      Sentence {sIndex + 1} (
                                      {sentence.issues?.length || 0} issues)
                                    </div>
                                    <div className="text-sm leading-relaxed">
                                      {sentence.originalText}
                                    </div>
                                  </div>
                                )
                              )}
                            </div>
                          </div>
                        )
                      )}
                    </div>
                  ) : currentAnswer ? (
                    <div className="whitespace-pre-wrap text-sm leading-relaxed">
                      {currentAnswer}
                    </div>
                  ) : (
                    <div className="text-gray-500">Chưa có bài làm</div>
                  )}
                </div>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-4 gap-3">
                <div className="bg-gray-100 p-3 rounded-lg text-center">
                  <div className="text-lg font-bold text-blue-600">
                    {apiResponse?.overall?.stats?.totalWords || 0}
                  </div>
                  <div className="text-xs text-gray-600">Words</div>
                </div>
                <div className="bg-gray-100 p-3 rounded-lg text-center">
                  <div className="text-lg font-bold text-blue-600">
                    {apiResponse?.overall?.stats?.totalSentences || 0}
                  </div>
                  <div className="text-xs text-gray-600">Sentences</div>
                </div>
                <div className="bg-gray-100 p-3 rounded-lg text-center">
                  <div className="text-lg font-bold text-blue-600">
                    {apiResponse?.overall?.stats?.totalParagraphs || 0}
                  </div>
                  <div className="text-xs text-gray-600">Paragraphs</div>
                </div>
                <div className="bg-gray-100 p-3 rounded-lg text-center">
                  <div className="text-lg font-bold text-blue-600">
                    {apiResponse?.overall?.stats?.totalIssues || 0}
                  </div>
                  <div className="text-xs text-gray-600">Issues</div>
                </div>
              </div>
            </div>

            {/* Analysis Panel - Right Side */}
            <div className="md:w-[40%] rounded-lg border border-gray-300 p-3 flex flex-col h-full overflow-y-auto">
              {/* Tabs */}
              <div className="flex border-b-2 border-gray-200 mb-4">
                {tabs.map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={`flex-1 py-2 px-3 text-sm font-medium border-b-2 transition-colors ${
                      activeTab === tab.key
                        ? "border-blue-500 text-blue-600"
                        : "border-transparent text-gray-500 hover:text-gray-700"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Tab Content */}
              <div className="flex-1 overflow-y-auto">{renderTabContent()}</div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
