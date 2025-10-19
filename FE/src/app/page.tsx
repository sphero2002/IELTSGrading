"use client";

import * as React from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import WritingPracticeForm from "@/components/writings/WritingPracticeForm";
import WritingResutl from "@/components/writings/WritingResutl";
import {
  gradeWritingV1,
  gradeWritingV2,
  type WritingGradeResult,
  type WritingGradeResultV1,
} from "@/services/writing";

export default function Home() {
  const [showResult, setShowResult] = React.useState(false);
  const [writingResult, setWritingResult] = React.useState<
    WritingGradeResult | WritingGradeResultV1 | null
  >(null);
  const [apiVersion, setApiVersion] = React.useState<"v1" | "v2">("v1");
  const [isLoading, setIsLoading] = React.useState(false);
  const [submittedPrompt, setSubmittedPrompt] = React.useState("");
  const [submittedEssay, setSubmittedEssay] = React.useState("");

  const handleBackToForm = () => {
    setShowResult(false);
    setWritingResult(null);
    setSubmittedPrompt("");
    setSubmittedEssay("");
  };

  // Helper function to map API response to WritingResutl props
  const mapToWritingResutlProps = (
    result: WritingGradeResult | WritingGradeResultV1,
    version: "v1" | "v2"
  ) => {
    if (version === "v1") {
      const v1Result = result as WritingGradeResultV1;
      return {
        title: "Task 2",
        lessonName: "IELTS Writing",
        testName: "Practice Test",
        questionHtml: `<p>${submittedPrompt}</p>`,
        answerHtml: `<p>${submittedEssay}</p>`,
        overallScore: v1Result?.scores?.overall,
        lexicalScore: v1Result?.scores?.lexicalResource,
        coherenceScore: v1Result?.scores?.coherenceCohesion,
        taskResponseScore: v1Result?.scores?.taskResponse,
        grammarScore: v1Result?.scores?.grammarAccuracy,
        suggestions:
          v1Result?.vocabularySuggestions?.map((item, index) => ({
            id: index,
            type: "vocabulary",
            text: item?.originalWord,
            content: item?.explanation,
            time: Date.now(),
          })) || [],
        feedbacks: v1Result?.feedbacks || [],
        processingTime: v1Result?.processingTime,
        stats: undefined, // V1 doesn't have stats
      };
    } else {
      const v2Result = result as WritingGradeResult;
      return {
        title: "Task 2",
        lessonName: "IELTS Writing",
        testName: "Practice Test",
        questionHtml: `<p>${submittedPrompt}</p>`,
        answerHtml: `<p>${
          (v2Result as any)?.essayStructure?.originalText || submittedEssay
        }</p>`,
        overallScore: v2Result?.overall?.scores?.overall,
        lexicalScore: v2Result?.overall?.scores?.lexicalResource,
        coherenceScore: v2Result?.overall?.scores?.coherenceCohesion,
        taskResponseScore: v2Result?.overall?.scores?.taskResponse,
        grammarScore: v2Result?.overall?.scores?.grammarAccuracy,
        suggestions:
          v2Result?.vocabulary?.map((item, index) => ({
            id: index,
            type: "vocabulary",
            text: item?.originalWord,
            content: item?.explanation,
            time: Date.now(),
          })) || [],
        feedbacks: [
          {
            criteria: "task-response",
            title: "Task Response",
            chainOfThought: v2Result?.criteria?.taskResponse?.chainOfThought,
            score: `Band ${v2Result?.criteria?.taskResponse?.score}`,
            feedback: v2Result?.criteria?.taskResponse?.feedback,
          },
          {
            criteria: "coherence-cohesion",
            title: "Coherence & Cohesion",
            chainOfThought:
              v2Result?.criteria?.coherenceCohesion?.chainOfThought,
            score: `Band ${v2Result?.criteria?.coherenceCohesion?.score}`,
            feedback: v2Result?.criteria?.coherenceCohesion?.feedback,
          },
          {
            criteria: "lexical-resource",
            title: "Lexical Resource",
            chainOfThought: v2Result?.criteria?.lexicalResource?.chainOfThought,
            score: `Band ${v2Result?.criteria?.lexicalResource?.score}`,
            feedback: v2Result?.criteria?.lexicalResource?.feedback,
          },
          {
            criteria: "grammar-accuracy",
            title: "Grammar Range & Accuracy",
            chainOfThought: v2Result?.criteria?.grammarAccuracy?.chainOfThought,
            score: `Band ${v2Result?.criteria?.grammarAccuracy?.score}`,
            feedback: v2Result?.criteria?.grammarAccuracy?.feedback,
          },
        ],
        processingTime: v2Result?.processingTime,
        stats: v2Result?.overall?.stats,
      };
    }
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

  const handleFormSubmit = async (
    values: {
      prompt: string;
      essay: string;
      language: "Vietnamese" | "English";
    },
    version: "v1" | "v2"
  ) => {
    setIsLoading(true);
    setApiVersion(version);
    try {
      const result =
        version === "v1"
          ? await gradeWritingV1({
              prompt: values.prompt,
              essay: values.essay,
              language: values.language,
              includeSegmentAnalysis: true,
              includeVocabularySuggestions: true,
              includeDetailedLexicalAnalysis: false,
              includeDetailedGrammarAnalysis: false,
              includeDetailedTaskResponseAnalysis: false,
              includeDetailedCoherenceAnalysis: false,
              sentencesPerChunk: 5,
            })
          : await gradeWritingV2({
              prompt: values.prompt,
              essay: values.essay,
              language: values.language,
              includeSegmentAnalysis: true,
              includeVocabularySuggestions: true,
              includeDetailedLexicalAnalysis: false,
              includeDetailedGrammarAnalysis: false,
              includeDetailedTaskResponseAnalysis: false,
              includeDetailedCoherenceAnalysis: false,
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
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
                API Version: {apiVersion.toUpperCase()}
              </span>
            </div>
          )}

          {!showResult ? (
            /* Writing Practice Form Component */
            <div className="mb-8">
              <WritingPracticeForm
                defaultPrompt="Write an essay about the importance of education in modern society."
                defaultEssay=""
                maxEssayChars={2000}
                onSubmit={handleFormSubmit}
                isLoading={isLoading}
              />
            </div>
          ) : (
            /* Writing Result Component - Full Screen */
            <>
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="text-lg">Đang chấm điểm...</div>
                </div>
              ) : writingResult ? (
                <WritingResutl
                  currentLayout={mapToWritingResutlProps(
                    writingResult,
                    apiVersion
                  )}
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
