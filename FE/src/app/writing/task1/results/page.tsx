"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  getGradingResultsList,
  type GradingResultListItem,
} from "@/services/writing";

export default function Task1GradingResultsListPage() {
  const router = useRouter();
  const [results, setResults] = React.useState<GradingResultListItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [page, setPage] = React.useState(1);
  const [pageSize] = React.useState(20);
  const [totalPages, setTotalPages] = React.useState(1);
  const [totalCount, setTotalCount] = React.useState(0);

  const fetchResults = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await getGradingResultsList(page, pageSize, "writing-task-1");
      setResults(response.items);
      setTotalPages(response.totalPages);
      setTotalCount(response.totalCount);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load results");
      console.error("Error fetching results:", err);
    } finally {
      setIsLoading(false);
    }
  }, [page, pageSize]);

  React.useEffect(() => {
    fetchResults();
  }, [fetchResults]);

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateString;
    }
  };

  const formatScore = (score: number) => {
    return score.toFixed(1);
  };

  const handleViewResult = (id: string) => {
    router.push(`/writing/task1/results/${id}`);
  };

  return (
    <div className="font-sans min-h-screen p-3 sm:p-4 md:p-8 pb-20 gap-8 sm:gap-16">
      <main className="flex flex-col gap-4 sm:gap-6 md:gap-[32px] items-center">
        <div className="w-full max-w-6xl">
          {/* Header - Mobile Optimized */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 mb-4 sm:mb-6">
            <h1 className="text-lg sm:text-xl md:text-2xl font-bold leading-tight">
              Writing Task 1 - Grading Results
            </h1>
            <div className="flex gap-2 flex-wrap">
              <Button
                variant="outline"
                size="sm"
                className="text-xs sm:text-sm flex-1 sm:flex-none min-w-[100px]"
                onClick={() => router.push("/writing/task1")}
              >
                New Practice
              </Button>
              <Button 
                variant="outline" 
                size="sm"
                className="text-xs sm:text-sm flex-1 sm:flex-none min-w-[80px]"
                onClick={() => router.push("/")}
              >
                Home
              </Button>
            </div>
          </div>

          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-8 sm:py-12">
              <div className="animate-spin rounded-full h-10 w-10 sm:h-12 sm:w-12 border-b-2 border-blue-500 mb-3 sm:mb-4"></div>
              <div className="text-sm sm:text-base md:text-lg font-medium text-gray-700">
                Loading results...
              </div>
            </div>
          ) : error ? (
            <div className="text-center py-6 sm:py-8 px-4">
              <p className="text-red-600 mb-4 text-sm sm:text-base break-words">{error}</p>
              <Button size="sm" onClick={fetchResults}>Retry</Button>
            </div>
          ) : results.length === 0 ? (
            <div className="text-center py-8 sm:py-12 px-4">
              <p className="text-gray-500 mb-4 text-sm sm:text-base">No grading results found</p>
              <Button size="sm" onClick={() => router.push("/writing/task1")}>
                Start New Practice
              </Button>
            </div>
          ) : (
            <>
              {/* Results count - Mobile optimized */}
              <div className="mb-3 sm:mb-4 text-xs sm:text-sm text-gray-600 px-1">
                Showing {results.length} of {totalCount} results (Page {page} of{" "}
                {totalPages})
              </div>

              {/* Results list - Mobile optimized cards */}
              <div className="space-y-3 sm:space-y-4">
                {results.map((result) => (
                  <div
                    key={result.id}
                    className="border border-gray-200 rounded-lg p-3 sm:p-4 hover:shadow-md active:shadow-lg transition-all cursor-pointer touch-manipulation bg-white"
                    onClick={() => handleViewResult(result.id)}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        {/* Score and Date - Stack on mobile */}
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 mb-2">
                          <span className="text-base sm:text-lg font-semibold text-blue-600 whitespace-nowrap">
                            Score: {formatScore(result.overallScore)}
                          </span>
                          <span className="text-xs text-gray-500 whitespace-nowrap">
                            {formatDate(result.createdAt)}
                          </span>
                        </div>
                        {/* Prompt - Better text wrapping on mobile */}
                        <p className="text-xs sm:text-sm text-gray-700 line-clamp-2 sm:line-clamp-3 break-words mb-2">
                          {result.prompt}
                        </p>
                        {/* Processing time */}
                        <div className="text-xs text-gray-500">
                          Processing time: {result.processingTime}
                        </div>
                      </div>
                      {/* View button - Full width on mobile */}
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full sm:w-auto min-w-[80px] touch-manipulation"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleViewResult(result.id);
                        }}
                      >
                        View
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination - Mobile optimized */}
              {totalPages > 1 && (
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-2 mt-4 sm:mt-6 pt-4 border-t border-gray-200">
                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 sm:flex-none min-w-[100px]"
                      disabled={page === 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      Previous
                    </Button>
                    <span className="text-xs sm:text-sm text-gray-600 whitespace-nowrap px-2">
                      Page {page} of {totalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 sm:flex-none min-w-[100px]"
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}

