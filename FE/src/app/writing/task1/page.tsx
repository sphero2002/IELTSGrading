"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import Footer from "@/components/layout/Footer";
import WritingTask1PracticeForm from "@/components/writings/WritingTask1PracticeForm";
import WritingResutl from "@/components/writings/WritingResutl";
import {
  gradeWritingTask1V2,
  type WritingGradeResult,
} from "@/services/writing";
import { useWritingContext } from "../WritingContext";

export default function WritingTask1Page() {
  const router = useRouter();
  const { showResult, setShowResult } = useWritingContext();
  const [writingResult, setWritingResult] =
    React.useState<WritingGradeResult | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);
  const [submittedPrompt, setSubmittedPrompt] = React.useState("");
  const [submittedEssay, setSubmittedEssay] = React.useState("");

  // Reset showResult when component mounts
  React.useEffect(() => {
    setShowResult(false);
  }, [setShowResult]);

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
    images: File[];
  }) => {
    setIsLoading(true);
    try {
      const result = await gradeWritingTask1V2({
        prompt: values.prompt,
        essay: values.essay,
        images: values.images,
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
    <div className="flex min-h-screen flex-col">
      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b bg-gradient-to-b from-background to-muted/20 py-12 md:py-16">
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]"></div>
          <div className="container relative px-4">
            <div className="mx-auto max-w-4xl space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-1000">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                  <h1 className="text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">
                    <span className="bg-gradient-to-r from-blue-600 via-purple-600 to-blue-600 bg-clip-text text-transparent bg-[length:200%_auto] animate-gradient">
                      Writing Task 1
                    </span>
                  </h1>
                  <p className="text-lg text-muted-foreground mt-2">
                    Practice IELTS Writing Task 1 with AI-powered feedback
                  </p>
                </div>
                <Button
                  variant="outline"
                  onClick={() => router.push("/writing/task1/results")}
                  className="shadow-sm hover:shadow-md transition-all duration-300"
                >
                  View All Results
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Content Section */}
        <section className="container py-12 px-4">
          <div className="mx-auto max-w-4xl">
            {showResult && (
              <div className="text-center mb-6 animate-in fade-in slide-in-from-top-4 duration-500">
                <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800 border border-green-200 shadow-sm">
                  API Version: V2
                </span>
              </div>
            )}

            {!showResult ? (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
                <div className="rounded-xl border bg-card p-6 shadow-sm hover:shadow-md transition-all duration-300">
                  <WritingTask1PracticeForm
                    defaultPrompt=""
                    defaultEssay=""
                    maxEssayChars={20000}
                    onSubmit={handleFormSubmit}
                    isLoading={isLoading}
                  />
                </div>
              </div>
            ) : (
              <>
                {isLoading ? (
                  <div className="flex flex-col items-center justify-center py-20 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <div className="relative">
                      <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full blur-xl opacity-20 animate-pulse"></div>
                      <div className="relative animate-spin rounded-full h-16 w-16 border-4 border-muted border-t-blue-600"></div>
                    </div>
                    <div className="text-xl font-semibold mt-6 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                      Grading Your Essay...
                    </div>
                    <div className="text-sm text-muted-foreground mt-2 text-center max-w-md">
                      This process may take a few minutes. Our AI is analyzing
                      your writing across all IELTS criteria.
                    </div>
                  </div>
                ) : writingResult ? (
                  <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
                    <WritingResutl
                      apiResponse={writingResult}
                      submittedEssay={submittedEssay}
                      title="Task 1"
                      lessonName="IELTS Writing"
                      testName="Practice Test"
                    />
                  </div>
                ) : (
                  <div className="text-center py-12 rounded-xl border bg-card shadow-sm animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <p className="text-muted-foreground">
                      No results to display
                    </p>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
