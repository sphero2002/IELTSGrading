"use client";

import * as React from "react";
import { useRouter, useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import WritingResutl from "@/components/writings/WritingResutl";
import {
  getGradingResultById,
  type WritingGradeResult,
} from "@/services/writing";

export default function Task1GradingResultDetailPage() {
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;

  const [result, setResult] = React.useState<WritingGradeResult | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!id) return;

    const fetchResult = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const data = await getGradingResultById(id);
        setResult(data);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load result"
        );
        console.error("Error fetching result:", err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchResult();
  }, [id]);

  if (isLoading) {
    return (
      <div className="font-sans min-h-screen p-4 sm:p-6 md:p-8 pb-20 gap-16">
        <main className="flex flex-col gap-6 sm:gap-8 md:gap-[32px] items-center">
          <div className="w-full max-w-4xl">
            <div className="flex flex-col items-center justify-center py-8 sm:py-10 md:py-12">
              <div className="animate-spin rounded-full h-10 w-10 sm:h-12 sm:w-12 border-b-2 border-blue-500 mb-4"></div>
              <div className="text-base sm:text-lg font-medium text-gray-700">
                Loading result...
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (error) {
    return (
      <div className="font-sans min-h-screen p-4 sm:p-6 md:p-8 pb-20 gap-16">
        <main className="flex flex-col gap-6 sm:gap-8 md:gap-[32px] items-center">
          <div className="w-full max-w-4xl">
            <div className="text-center py-8 sm:py-10 md:py-12 px-4">
              <p className="text-red-600 mb-4 text-sm sm:text-base">{error}</p>
              <div className="flex flex-col sm:flex-row gap-2 justify-center">
                <Button 
                  onClick={() => router.push("/writing/task1/results")}
                  className="w-full sm:w-auto"
                >
                  Back to Results
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => router.push("/")}
                  className="w-full sm:w-auto"
                >
                  Home
                </Button>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="font-sans min-h-screen p-4 sm:p-6 md:p-8 pb-20 gap-16">
        <main className="flex flex-col gap-6 sm:gap-8 md:gap-[32px] items-center">
          <div className="w-full max-w-4xl">
            <div className="text-center py-8 sm:py-10 md:py-12 px-4">
              <p className="text-gray-500 mb-4 text-sm sm:text-base">Result not found</p>
              <Button 
                onClick={() => router.push("/writing/task1/results")}
                className="w-full sm:w-auto"
              >
                Back to Results
              </Button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="font-sans min-h-screen p-4 sm:p-6 md:p-8 pb-20 gap-16">
      <main className="flex flex-col gap-6 sm:gap-8 md:gap-[32px] items-center">
        <div className="w-full max-w-4xl">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 sm:gap-2 mb-4 sm:mb-6">
            <h1 className="text-xl sm:text-2xl font-bold">Writing Task 1 - Grading Result</h1>
            <div className="flex flex-col sm:flex-row gap-2">
              <Button
                variant="outline"
                onClick={() => router.push("/writing/task1/results")}
                className="w-full sm:w-auto"
              >
                Back to Results
              </Button>
              <Button 
                variant="outline" 
                onClick={() => router.push("/")}
                className="w-full sm:w-auto"
              >
                Home
              </Button>
            </div>
          </div>

          <div className="text-center mb-4">
            <span className="inline-flex items-center px-2 sm:px-3 py-1 rounded-full text-xs sm:text-sm font-medium bg-green-100 text-green-800">
              API Version: V2
            </span>
          </div>

          <WritingResutl
            apiResponse={result}
            submittedEssay={result.essayStructure?.originalText || ""}
            title="Task 1"
            lessonName="IELTS Writing"
            testName="Practice Test"
          />
        </div>
      </main>
    </div>
  );
}

