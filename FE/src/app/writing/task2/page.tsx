"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import WritingPracticeForm from "@/components/writings/WritingPracticeForm";
import WritingResutl from "@/components/writings/WritingResutl";
import { gradeWritingV2, type WritingGradeResult } from "@/services/writing";

export default function WritingTask2Page() {
  const router = useRouter();
  const [showResult, setShowResult] = React.useState(false);
  const [writingResult, setWritingResult] =
    React.useState<WritingGradeResult | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);
  const [submittedPrompt, setSubmittedPrompt] = React.useState("");
  const [submittedEssay, setSubmittedEssay] = React.useState("");

  const handleBackToForm = () => {
    setShowResult(false);
    setWritingResult(null);
    setSubmittedPrompt("");
    setSubmittedEssay("");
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

  const handleFormSubmit = async (values: {
    prompt: string;
    essay: string;
  }) => {
    setIsLoading(true);
    try {
      const result = await gradeWritingV2({
        prompt: values.prompt,
        essay: values.essay,
        language: "English",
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
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="font-sans min-h-screen p-8 pb-20 gap-16 sm:px-4">
      <main className="flex flex-col gap-[32px] items-center">
        <div className="w-full max-w-4xl">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-2xl font-bold">Writing Task 2</h1>
            <Button
              variant="outline"
              onClick={() => router.push("/writing/task2/results")}
            >
              View All Results
            </Button>
          </div>

          {showResult && (
            <div className="text-center mb-4">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
                API Version: V2
              </span>
            </div>
          )}

          {!showResult ? (
            <div className="mb-8">
              <WritingPracticeForm
                defaultPrompt=""
                defaultEssay=""
                maxEssayChars={20000}
                onSubmit={handleFormSubmit}
                isLoading={isLoading}
              />
            </div>
          ) : (
            <>
              {isLoading ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mb-4"></div>
                  <div className="text-lg font-medium text-gray-700">
                    Grading...
                  </div>
                  <div className="text-sm text-gray-500 mt-2">
                    This process may take a few minutes, please wait
                  </div>
                </div>
              ) : writingResult ? (
                <WritingResutl
                  apiResponse={writingResult}
                  submittedEssay={submittedEssay}
                  title="Task 2"
                  lessonName="IELTS Writing"
                  testName="Practice Test"
                />
              ) : (
                <div className="text-center py-8 text-gray-500">
                  No results to display
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}

