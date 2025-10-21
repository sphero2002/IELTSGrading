"use client";

import * as React from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import WritingPracticeForm from "@/components/writings/WritingPracticeForm";
import WritingResutl from "@/components/writings/WritingResutl";
import WritingResutlDemo from "@/components/writings/WritingResutl-demo";
import { gradeWritingV2, type WritingGradeResult } from "@/services/writing";

export default function Home() {
  const [showResult, setShowResult] = React.useState(false);
  const [showDemo, setShowDemo] = React.useState(false);
  const [writingResult, setWritingResult] =
    React.useState<WritingGradeResult | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);
  const [submittedPrompt, setSubmittedPrompt] = React.useState("");
  const [submittedEssay, setSubmittedEssay] = React.useState("");

  const handleBackToForm = () => {
    setShowResult(false);
    setShowDemo(false);
    setWritingResult(null);
    setSubmittedPrompt("");
    setSubmittedEssay("");
  };

  // Pass raw API response to WritingResutl component
  const prepareWritingResutlProps = (result: WritingGradeResult) => {
    return {
      // Raw API response
      apiResponse: result,
      // Additional UI data
      title: "Task 2",
      lessonName: "IELTS Writing",
      testName: "Practice Test",
      submittedPrompt: submittedPrompt,
      submittedEssay: submittedEssay,
    };
  };

  // Listen for back to form message
  React.useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data.type === "BACK_TO_FORM") {
        handleBackToForm();
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  const handleShowDemo = () => {
    setShowDemo(true);
    setShowResult(false);
  };

  const handleFormSubmit = async (values: {
    prompt: string;
    essay: string;
    language: "Vietnamese" | "English";
  }) => {
    setIsLoading(true);
    try {
      const result = await gradeWritingV2({
        prompt: values.prompt,
        essay: values.essay,
        language: values.language,
        includeSegmentAnalysis: true,
        includeVocabularySuggestions: true,
        includeDetailedLexicalAnalysis: true,
        includeDetailedGrammarAnalysis: true,
        includeDetailedTaskResponseAnalysis: true,
        includeDetailedCoherenceAnalysis: true,
        sentencesPerChunk: 5,
      });
      setSubmittedPrompt(values.prompt);
      setSubmittedEssay(values.essay);
      setWritingResult(result);
      setShowResult(true);
    } catch (error) {
      console.error("Error grading writing:", error);
      // Có thể thêm toast notification ở đây
    } finally {
      setIsLoading(false);
    }
  };
  return (
    <div className="font-sans min-h-screen p-8 pb-20 gap-16 sm:p-20">
      <main className="flex flex-col gap-[32px] items-center">
        <Image
          className="dark:invert"
          src="/next.svg"
          alt="Next.js logo"
          width={180}
          height={38}
          priority
        />

        <div className="w-full max-w-4xl">
          <h1 className="text-2xl font-bold mb-6 text-center">
            Writing Practice
          </h1>
          {showResult && (
            <div className="text-center mb-4">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
                API Version: V2
              </span>
            </div>
          )}

          {!showResult && !showDemo ? (
            /* Writing Practice Form Component */
            <div className="mb-8">
              <div className="flex gap-4 mb-6">
                <Button
                  onClick={handleShowDemo}
                  className="bg-purple-600 hover:bg-purple-700 text-white"
                >
                  Xem Demo Result
                </Button>
              </div>
              <WritingPracticeForm
                defaultPrompt="Write an essay about the importance of education in modern society."
                defaultEssay=""
                maxEssayChars={2000}
                onSubmit={handleFormSubmit}
                isLoading={isLoading}
              />
            </div>
          ) : showDemo ? (
            /* Demo Result Component */
            <WritingResutlDemo />
          ) : (
            /* Writing Result Component - Full Screen */
            <>
              {isLoading ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mb-4"></div>
                  <div className="text-lg font-medium text-gray-700">
                    Đang chấm điểm...
                  </div>
                  <div className="text-sm text-gray-500 mt-2">
                    Quá trình này có thể mất vài phút, vui lòng đợi
                  </div>
                </div>
              ) : writingResult ? (
                <WritingResutl
                  currentLayout={prepareWritingResutlProps(writingResult)}
                />
              ) : (
                <div className="text-center py-8 text-gray-500">
                  Không có kết quả để hiển thị
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
