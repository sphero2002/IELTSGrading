"use client";

import * as React from "react";
import Image from "next/image";
import { gradeWriting, type WritingGradeResult } from "@/services/writing";

type Suggestion = {
  id: number | string;
  type?: string;
  text: string;
  content?: string;
  time?: number;
};

export default function WritingResutl({
  currentLayout,
}: {
  currentLayout?: any;
}) {
  const [listComment, setListComment] = React.useState<Suggestion[]>([]);
  const [currentAnswer, setCurrentAnswer] = React.useState<string>("");
  const [layout, setLayout] = React.useState<any>(currentLayout || null);
  const [showPrompt, setShowPrompt] = React.useState(false);
  const [scoreIndex, setScoreIndex] = React.useState(0);

  React.useEffect(() => {
    if (currentLayout) {
      setLayout(currentLayout);
      setCurrentAnswer(currentLayout.answerHtml || currentLayout.answer || "");
      if (Array.isArray(currentLayout.suggestions))
        setListComment(currentLayout.suggestions);
    }
  }, [currentLayout]);

  const scoreSlides = React.useMemo(
    () => [
      {
        key: "lexical",
        label: "Lexical Resources",
        value:
          typeof layout?.lexicalScore === "number" ? layout.lexicalScore : 6.0,
      },
      {
        key: "coherence",
        label: "Coherence & Cohesion",
        value:
          typeof layout?.coherenceScore === "number"
            ? layout.coherenceScore
            : 6.0,
      },
      {
        key: "task",
        label: "Task Response",
        value:
          typeof layout?.taskResponseScore === "number"
            ? layout.taskResponseScore
            : 6.0,
      },
      {
        key: "grammar",
        label: "Grammar Range & Accuracy",
        value:
          typeof layout?.grammarScore === "number" ? layout.grammarScore : 6.0,
      },
    ],
    [layout]
  );
  const currentScoreSlide = scoreSlides[scoreIndex] || scoreSlides[0];
  const overallScore = React.useMemo(() => {
    const provided =
      typeof layout?.overallScore === "number"
        ? layout.overallScore
        : typeof layout?.bandScore === "number"
        ? layout.bandScore
        : undefined;
    if (typeof provided === "number") return provided;
    const values = scoreSlides.map((s) => Number(s.value) || 0);
    const avg = values.length
      ? values.reduce((sum, v) => sum + v, 0) / values.length
      : 6.0;
    return Number(avg.toFixed(1));
  }, [layout, scoreSlides]);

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

  return (
    <div className="fixed inset-0 bg-white overflow-auto">
      <div className="p-4 md:p-6">
        <div className="flex items-center gap-2 text-[22px] font-semibold mb-3">
          <span>Writing</span>
          <span>/</span>
          <span>
            {layout?.title ||
              (layout?.task === 1 ? "Task 1" : "Task 2") ||
              "Task"}
          </span>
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
              {layout?.lessonName} - {layout?.testName}
            </div>
            {layout?.stats && (
              <div className="flex items-center gap-4 text-sm text-gray-600">
                <span>Issues: {layout.stats.totalIssues}</span>
                <span>Critical: {layout.stats.criticalIssues}</span>
                <span>Improvements: {layout.stats.improvementAreas}</span>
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
                {layout?.questionHtml || layout?.qusetion ? (
                  <div
                    dangerouslySetInnerHTML={{
                      __html: layout?.questionHtml || layout?.qusetion,
                    }}
                  />
                ) : (
                  <div className="text-gray-500">No prompt</div>
                )}
              </div>
              {layout?.imageUrl || layout?.img ? (
                <Image
                  src={(layout?.imageUrl || layout?.img) as string}
                  alt="prompt"
                  width={400}
                  height={300}
                  className="mt-3"
                />
              ) : null}
            </>
          )}

          <div className="mt-4 flex flex-col md:flex-row gap-3 md:gap-4">
            <div className="md:w-[60%] rounded-lg border border-gray-300 p-3 min-h-[320px]">
              {currentAnswer ? (
                <div dangerouslySetInnerHTML={{ __html: currentAnswer }} />
              ) : (
                <div className="text-gray-500">Chưa có bài làm</div>
              )}
            </div>
            <div className="md:w-[40%] rounded-lg border border-gray-300 p-3 flex flex-col">
              <div className="sticky top-0 z-[1] mb-2 grid grid-cols-[36px_1fr_36px] items-center gap-2 bg-white pb-1">
                <button
                  type="button"
                  className="h-8 w-8 rounded-md border"
                  onClick={() =>
                    setScoreIndex(
                      (i) => (i - 1 + scoreSlides.length) % scoreSlides.length
                    )
                  }
                >
                  ‹
                </button>
                <div className="w-full rounded-xl bg-[#F7B500] px-2 py-2 text-center font-extrabold text-[#1b1b1b]">
                  <div className="text-[12px] font-bold leading-none">
                    {currentScoreSlide.label}
                  </div>
                  <div className="text-[24px] font-extrabold">
                    {(currentScoreSlide.value as number).toFixed
                      ? (currentScoreSlide.value as number).toFixed(1)
                      : currentScoreSlide.value}
                  </div>
                </div>
                <button
                  type="button"
                  className="h-8 w-8 rounded-md border"
                  onClick={() =>
                    setScoreIndex((i) => (i + 1) % scoreSlides.length)
                  }
                >
                  ›
                </button>
              </div>
              <div className="text-[14px] font-semibold mb-1">
                Gợi ý nâng cấp từ vựng
              </div>
              <div className="space-y-2 overflow-auto">
                {listComment
                  .sort((a, b) => (b.time || 0) - (a.time || 0))
                  .map((item) => (
                    <div
                      key={item.id}
                      className="relative rounded-xl bg-white p-3 shadow"
                    >
                      <div className="mb-1 inline-flex rounded-lg bg-[#EAF3FF] px-2 py-0.5 text-[12px] font-bold text-[#1E64D6]">
                        Vocabulary Suggestion
                      </div>
                      <div className="mb-1 text-sm italic text-gray-600">
                        {`"${item.text}"`}
                      </div>
                      {item.content ? (
                        <div className="text-sm text-gray-800 whitespace-pre-wrap">
                          {item.content}
                        </div>
                      ) : null}
                    </div>
                  ))}
              </div>

              {/* Feedbacks from BE API v2 */}
              {layout?.feedbacks && layout.feedbacks.length > 0 && (
                <div className="mt-4">
                  <div className="text-[14px] font-semibold mb-2">
                    Chi tiết đánh giá
                  </div>
                  <div className="space-y-3">
                    {layout.feedbacks.map((feedback: any, index: number) => (
                      <div
                        key={index}
                        className="border rounded-lg p-3 bg-gray-50"
                      >
                        <h4 className="font-semibold text-sm mb-1">
                          {feedback.title} - {feedback.score}
                        </h4>
                        <div className="text-xs text-gray-600 mb-2">
                          <strong>Chain of Thought:</strong>{" "}
                          {feedback.chainOfThought}
                        </div>
                        <div
                          className="text-sm text-gray-800"
                          dangerouslySetInnerHTML={{
                            __html: feedback.feedback,
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
