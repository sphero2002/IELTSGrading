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
    <div className="font-sans min-h-screen p-8 pb-20 gap-16 sm:px-4">
      <main className="flex flex-col gap-[32px] items-center">
        <div className="w-full max-w-6xl">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-2xl font-bold">Writing Task 1 - Grading Results</h1>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => router.push("/writing/task1")}
              >
                New Practice
              </Button>
              <Button variant="outline" onClick={() => router.push("/")}>
                Home
              </Button>
            </div>
          </div>

          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mb-4"></div>
              <div className="text-lg font-medium text-gray-700">
                Loading results...
              </div>
            </div>
          ) : error ? (
            <div className="text-center py-8">
              <p className="text-red-600 mb-4">{error}</p>
              <Button onClick={fetchResults}>Retry</Button>
            </div>
          ) : results.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-500 mb-4">No grading results found</p>
              <Button onClick={() => router.push("/writing/task1")}>
                Start New Practice
              </Button>
            </div>
          ) : (
            <>
              <div className="mb-4 text-sm text-gray-600">
                Showing {results.length} of {totalCount} results (Page {page} of{" "}
                {totalPages})
              </div>

              <div className="space-y-4">
                {results.map((result) => (
                  <div
                    key={result.id}
                    className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer"
                    onClick={() => handleViewResult(result.id)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <span className="text-lg font-semibold text-blue-600">
                            Score: {formatScore(result.overallScore)}
                          </span>
                          <span className="text-xs text-gray-500">
                            {formatDate(result.createdAt)}
                          </span>
                        </div>
                        <p className="text-sm text-gray-700 line-clamp-2">
                          {result.prompt}
                        </p>
                        <div className="mt-2 text-xs text-gray-500">
                          Processing time: {result.processingTime}
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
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

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-6">
                  <Button
                    variant="outline"
                    disabled={page === 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  <span className="text-sm text-gray-600">
                    Page {page} of {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}

