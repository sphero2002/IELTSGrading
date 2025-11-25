"use client";

import React from "react";
import {
  getQualityColor,
  getQualitySeverity,
  getIssueTypeColor,
} from "@/constants/qualityLevels";
import {
  QualityLevelBadge,
  SeverityBadge,
} from "@/components/ui/quality-level-badge";

// Import from refactored modules
import { TABS, CRITERIA_META } from "./WritingResult/constants";
import {
  WritingResultProps,
  Suggestion,
  Issue,
  CriterionKey,
} from "./WritingResult/types";
import {
  useIssues,
  useCriteriaFeedback,
  useSentenceRange,
  useFilteredIssues,
  useVocabularySuggestions,
} from "./WritingResult/hooks";
import { renderTextComparison } from "./WritingResult/utils/textComparison";
import {
  highlightTextWithIssues,
  renderTextWithIssuesWithinRange,
} from "./WritingResult/utils/textHighlighting";
import { mergeIssuesBySentence } from "./WritingResult/utils/issueHelpers";
import {
  IssueDetails,
  StatsSection,
  SentenceAnalysis,
  TaskParagraphAnalysis,
} from "./WritingResult/components";
import { usePathname } from "next/navigation";
import { useRouter } from "next/navigation";
import Link from "next/link";

const WritingResutl: React.FC<WritingResultProps> = ({
  apiResponse,
  submittedEssay = "",
  title = "Writing Result",
  lessonName = "Lesson",
  testName = "Test",
}) => {
  // Check if this is Task 1 (has images)
  const pathname = usePathname();
  const router = useRouter();
  const isTask1 = apiResponse?.imageUrls && apiResponse.imageUrls.length > 0;
  const [currentAnswer, setCurrentAnswer] = React.useState<string>("");
  const [showPrompt, setShowPrompt] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState<CriterionKey | "overview">(
    "lexical"
  );
  const [isTabChanging, setIsTabChanging] = React.useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = React.useState<
    number | null
  >(null);
  const [selectedIssueId, setSelectedIssueId] = React.useState<string | null>(
    null
  );
  const [hoveredIssue, setHoveredIssue] = React.useState<Issue | null>(null);
  const [tooltipPosition, setTooltipPosition] = React.useState<{
    x: number;
    y: number;
  }>({ x: 0, y: 0 });
  const tooltipRef = React.useRef<HTMLDivElement | null>(null);
  const [showAnalysis, setShowAnalysis] = React.useState(true);
  const [viewMode, setViewMode] = React.useState<"essay" | "analysis">("essay");
  const touchStartXRef = React.useRef<number | null>(null);
  const handleTouchStart = React.useCallback((e: React.TouchEvent) => {
    if (typeof window !== "undefined" && window.innerWidth >= 768) {
      return;
    }
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  }, []);

  const handleTouchEnd = React.useCallback(
    (e: React.TouchEvent) => {
      if (typeof window !== "undefined" && window.innerWidth >= 768) {
        return;
      }
      if (touchStartXRef.current === null) {
        return;
      }
      const touchEndX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
      const deltaX = touchEndX - touchStartXRef.current;
      const threshold = 40;

      if (deltaX <= -threshold && viewMode === "essay") {
        setViewMode("analysis");
      } else if (deltaX >= threshold && viewMode === "analysis") {
        setViewMode("essay");
      }

      touchStartXRef.current = null;
    },
    [viewMode]
  );
  const tabContentRef = React.useRef<HTMLDivElement>(null);
  const tabButtonRefs = React.useRef<Record<string, HTMLButtonElement | null>>(
    {}
  );
  const tabsContainerRef = React.useRef<HTMLDivElement>(null);
  const [indicatorStyle, setIndicatorStyle] = React.useState<{
    left: number;
    width: number;
    color: string;
    shadow: string;
  }>({
    left: 0,
    width: 0,
    color: "#f97316",
    shadow: "0 2px 8px rgba(249, 115, 22, 0.4)",
  });
  const scrollToIssueRef = React.useRef<string | null>(null);
  const isScrollingToIssueRef = React.useRef(false);
  const scrollTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);
  const clickDebounceRef = React.useRef<NodeJS.Timeout | null>(null);
  const previousTabRef = React.useRef<CriterionKey | "overview">("lexical");

  // Track selected sentence range for left-side focus
  const [selectedSentenceRange, setSelectedSentenceRange] = React.useState<{
    start: number;
    end: number;
    text: string;
  } | null>(null);

  // Use custom hooks
  const { allIssues, essayIssues, criteriaIssues } = useIssues(
    apiResponse,
    submittedEssay
  );
  const { getCriterionBundle } = useCriteriaFeedback(apiResponse);
  const { getSentenceRangeForIssue } = useSentenceRange(currentAnswer);
  const { getFilteredIssuesForActiveTab } = useFilteredIssues(
    activeTab,
    apiResponse,
    essayIssues,
    criteriaIssues,
    currentAnswer,
    getSentenceRangeForIssue
  );
  const listComment = useVocabularySuggestions(essayIssues);

  const selectIssueAndSentence = (issue: any) => {
    setSelectedIssueId((prev) => {
      // Toggle: if clicking the same issue, deselect it
      const next = prev === issue?.id ? null : issue?.id;
      if (next === null) {
        setSelectedSentenceRange(null);
        scrollToIssueRef.current = null;
      } else {
        const range = getSentenceRangeForIssue(issue, currentAnswer);
        setSelectedSentenceRange(range);
        const issueType = issue?.type;
        if (issueType === "vocabulary" || issueType === "lexical-resource") {
          setActiveTab("lexical");
        } else if (
          issueType === "grammar" ||
          issueType === "grammar-accuracy"
        ) {
          setActiveTab("grammar");
        } else if (issueType === "task-response") {
          setActiveTab("task");
        } else if (
          issueType === "coherence-cohesion" ||
          issueType === "coherence"
        ) {
          setActiveTab("coherence");
        }
        scrollToIssueRef.current = next;
        isScrollingToIssueRef.current = true;
      }
      return next;
    });
  };

  // Initialize currentAnswer from API response
  React.useEffect(() => {
    if (apiResponse) {
      setCurrentAnswer(
        apiResponse?.essayStructure?.originalText || submittedEssay
      );
    }
  }, [apiResponse, submittedEssay]);

  // Scroll to selected issue when selectedIssueId or activeTab changes
  React.useEffect(() => {
    if (!selectedIssueId || !tabContentRef.current) {
      return;
    }

    // Cancel any pending scroll operations
    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current);
      scrollTimeoutRef.current = null;
    }

    // Wait for tab content to render after tab switch
    const scrollToIssue = (attempts = 0) => {
      if (attempts > 15) {
        isScrollingToIssueRef.current = false;
        return; // Max 15 attempts (750ms)
      }

      // Use single RAF for better performance
      requestAnimationFrame(() => {
        if (!tabContentRef.current || !selectedIssueId) {
          isScrollingToIssueRef.current = false;
          return;
        }

        // Try to find the issue element
        const selectedElement = tabContentRef.current.querySelector(
          `[data-issue-id="${selectedIssueId}"]`
        ) as HTMLElement;

        if (selectedElement) {
          // Calculate position for smooth scroll
          const container = tabContentRef.current;
          const elementRect = selectedElement.getBoundingClientRect();
          const containerRect = container.getBoundingClientRect();
          const relativeTop =
            elementRect.top - containerRect.top + container.scrollTop;

          // Scroll to show the element with some padding at the top
          const padding = 100;
          const targetPosition = relativeTop - padding;

          // Smooth scroll
          container.scrollTo({
            top: Math.max(0, targetPosition),
            behavior: "smooth",
          });

          // Add visual highlight immediately
          selectedElement.classList.add(
            "ring-4",
            "ring-blue-500",
            "ring-opacity-75",
            "transition-all",
            "duration-500",
            "shadow-lg",
            "shadow-blue-500/50"
          );

          // Remove highlight after 2 seconds (reduced from 3)
          setTimeout(() => {
            selectedElement.classList.remove(
              "ring-4",
              "ring-blue-500",
              "ring-opacity-75",
              "ring-opacity-50",
              "shadow-lg",
              "shadow-blue-500/50"
            );
          }, 2000);

          scrollToIssueRef.current = selectedIssueId;
          isScrollingToIssueRef.current = false;
        } else if (attempts < 15) {
          // Retry after a short delay if element not found
          scrollTimeoutRef.current = setTimeout(
            () => scrollToIssue(attempts + 1),
            50
          );
        } else {
          isScrollingToIssueRef.current = false;
        }
      });
    };

    // Start scrolling with minimal delay
    const initialDelay = scrollToIssueRef.current === selectedIssueId ? 0 : 100;
    scrollTimeoutRef.current = setTimeout(() => scrollToIssue(), initialDelay);

    return () => {
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
        scrollTimeoutRef.current = null;
      }
    };
  }, [selectedIssueId, activeTab]);

  // Reset selection when switching tabs manually (but not if we're scrolling to an issue)
  React.useEffect(() => {
    // Only reset if tab changed manually (not due to issue selection)
    const tabChangedManually = previousTabRef.current !== activeTab;
    const wasScrollingToIssue =
      isScrollingToIssueRef.current || scrollToIssueRef.current !== null;

    // Update previous tab reference
    previousTabRef.current = activeTab;

    // Only reset if user manually switched tab (not programmatically for issue selection)
    if (tabChangedManually && !wasScrollingToIssue) {
      // User manually switched tab, so deselect issue
      setSelectedIssueId(null);
      setSelectedSentenceRange(null);
      scrollToIssueRef.current = null;
    }

    // Reset flag after a delay to allow scroll to complete
    const resetTimeout = setTimeout(() => {
      if (!scrollToIssueRef.current) {
        isScrollingToIssueRef.current = false;
      }
    }, 500);

    return () => clearTimeout(resetTimeout);
  }, [activeTab]);

  // Handle keyboard events for image popup
  React.useEffect(() => {
    if (selectedImageIndex === null || !apiResponse?.imageUrls) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedImageIndex(null);
      } else if (e.key === "ArrowLeft" && apiResponse.imageUrls.length > 1) {
        setSelectedImageIndex(
          selectedImageIndex > 0
            ? selectedImageIndex - 1
            : apiResponse.imageUrls.length - 1
        );
      } else if (e.key === "ArrowRight" && apiResponse.imageUrls.length > 1) {
        setSelectedImageIndex(
          selectedImageIndex < apiResponse.imageUrls.length - 1
            ? selectedImageIndex + 1
            : 0
        );
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedImageIndex, apiResponse?.imageUrls]);

  // Hide tooltip and deselect issue on click outside
  React.useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      // Hide tooltip
      setHoveredIssue(null);
      // Reset position when hiding
      setTooltipPosition({ x: 0, y: 0 });

      // Deselect issue if clicking outside of issue elements
      const target = e.target as HTMLElement;
      // Check if click is on an issue element (both in left column and right column)
      const isIssueElement = target.closest("[data-issue-id]");
      const isIssueHighlight = target.closest("span[data-issue-id]");
      const isTabButton =
        target.closest("button[data-tab-button]") ||
        target.closest("button")?.closest('[class*="tab"]');

      // If clicking on an issue element, don't deselect (handled by issue onClick)
      if (isIssueElement || isIssueHighlight) {
        return;
      }

      // If clicking on tab button, don't deselect here (handled by tab onClick)
      if (isTabButton) {
        return;
      }

      // Deselect if clicking anywhere else and there's a selected issue
      if (selectedIssueId) {
        // Only deselect if not clicking on interactive elements
        const isInteractive =
          target.closest("button") ||
          target.closest("a") ||
          target.closest('[role="button"]') ||
          target.closest("input") ||
          target.closest("textarea") ||
          target.closest("select");

        if (!isInteractive) {
          setSelectedIssueId(null);
          setSelectedSentenceRange(null);
          scrollToIssueRef.current = null;
        }
      }
    };

    // Add click listener to hide tooltip and deselect
    document.addEventListener("click", handleClick, true);
    return () => {
      document.removeEventListener("click", handleClick, true);
    };
  }, [selectedIssueId]);

  // Update indicator position when tab changes
  React.useEffect(() => {
    const updateIndicator = () => {
      const activeButton = tabButtonRefs.current[activeTab];
      const container = tabsContainerRef.current;
      if (!activeButton || !container) return;

      const containerRect = container.getBoundingClientRect();
      const buttonRect = activeButton.getBoundingClientRect();
      const left = buttonRect.left - containerRect.left;
      const width = buttonRect.width;

      const colors: Record<string, { bg: string; shadow: string }> = {
        lexical: {
          bg: "#8B5CF6",
          shadow: "0 2px 8px rgba(139, 92, 246, 0.4)",
        },
        grammar: {
          bg: "#F59E0B",
          shadow: "0 2px 8px rgba(245, 158, 11, 0.4)",
        },
        task: {
          bg: "#10B981",
          shadow: "0 2px 8px rgba(16, 185, 129, 0.4)",
        },
        coherence: {
          bg: "#3B82F6",
          shadow: "0 2px 8px rgba(59, 130, 246, 0.4)",
        },
      };
      const color = colors[activeTab] || colors.lexical;

      setIndicatorStyle({
        left,
        width,
        color: color.bg,
        shadow: color.shadow,
      });
    };

    // Use requestAnimationFrame to ensure DOM is ready
    requestAnimationFrame(() => {
      updateIndicator();
    });

    // Update on window resize
    const handleResize = () => {
      requestAnimationFrame(() => {
        updateIndicator();
      });
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [activeTab]);

  const overallScore = React.useMemo(() => {
    return apiResponse?.overall?.scores?.overall || 6.0;
  }, [apiResponse]);

  const scoreDetails = React.useMemo(
    () => [
      {
        key: "lexical",
        label: "Lexical",
        color: "#8B5CF6",
        value: apiResponse?.overall?.scores?.lexicalResource ?? 0,
      },
      {
        key: "grammar",
        label: "Grammar",
        color: "#F59E0B",
        value: apiResponse?.overall?.scores?.grammarAccuracy ?? 0,
      },
      {
        key: "task",
        label: "Task",
        color: "#10B981",
        value: apiResponse?.overall?.scores?.taskResponse ?? 0,
      },
      {
        key: "coherence",
        label: "Coherence",
        color: "#3B82F6",
        value: apiResponse?.overall?.scores?.coherenceCohesion ?? 0,
      },
    ],
    [apiResponse]
  );

  const getScoreArcStyle = React.useCallback(
    (color: string, score?: number | null) => {
      const safeScore =
        typeof score === "number" && !Number.isNaN(score)
          ? Math.min(Math.max(score, 0), 9)
          : 0;
      const degrees = (safeScore / 9) * 360;
      return {
        background: `conic-gradient(${color} 0deg, ${color} ${degrees}deg, #E5E7EB ${degrees}deg, #E5E7EB 360deg)`,
      };
    },
    []
  );

  const formatScore = (score?: number | null) =>
    typeof score === "number" && !Number.isNaN(score)
      ? score.toFixed(1)
      : "0.0";

  const mobileScoreDetails = React.useMemo(
    () => [
      {
        key: "overall",
        label: "Overall",
        color: "#3B82F6",
        value: overallScore,
      },
      ...scoreDetails,
    ],
    [overallScore, scoreDetails]
  );

  // Memoize issue lookup for better performance
  const issuesMapRef = React.useRef<Map<string, Issue>>(new Map());
  React.useEffect(() => {
    const map = new Map<string, Issue>();
    getFilteredIssuesForActiveTab().forEach((issue) => {
      map.set(issue.id, issue);
    });
    issuesMapRef.current = map;
  }, [getFilteredIssuesForActiveTab]);

  // Update tooltip position via state to prevent flickering
  const updateTooltipPosition = React.useCallback((e: React.MouseEvent) => {
    // Update position state immediately to prevent flickering at top-left corner
    setTooltipPosition({ x: e.clientX + 12, y: e.clientY + 12 });
    // Also update directly via DOM for smooth movement
    if (tooltipRef.current) {
      tooltipRef.current.style.left = `${e.clientX + 12}px`;
      tooltipRef.current.style.top = `${e.clientY + 12}px`;
    }
  }, []);

  const tabs = TABS;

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

  // getFilteredIssuesForActiveTab is now provided by useFilteredIssues hook

  // Wrapper for highlightTextWithIssues to add onClick handlers
  const highlightTextWithIssuesWithHandlers = React.useMemo(() => {
    return (text: string, issues: Issue[]) => {
      const highlighted = highlightTextWithIssues(
        text,
        issues,
        selectedIssueId,
        selectedSentenceRange
      );
      // Add onClick handlers to highlighted spans
      return React.Children.map(highlighted, (child) => {
        if (React.isValidElement(child)) {
          const props = child.props as { "data-issue-id"?: string };
          if (props["data-issue-id"]) {
            const issueId = props["data-issue-id"];
            const issue =
              issuesMapRef.current.get(issueId) ||
              issues.find((i) => i.id === issueId);
            if (issue) {
              // Check if this issue's border is visible (not hidden)
              // Only show the selected issue, hide all others
              let isBorderVisible = true;
              if (selectedIssueId) {
                isBorderVisible = selectedIssueId === issue.id;
              }

              // Only add mouse event handlers if border is visible
              const mouseHandlers = isBorderVisible
                ? {
                    onMouseEnter: (e: React.MouseEvent) => {
                      // Update position first to prevent flickering
                      updateTooltipPosition(e);
                      // Then set hovered issue
                      // Ensure severity is mapped from qualityLevel if available
                      const normalizedIssue =
                        issue.qualityLevel !== undefined &&
                        issue.qualityLevel !== null
                          ? {
                              ...issue,
                              severity: getQualitySeverity(issue.qualityLevel),
                            }
                          : issue;
                      setHoveredIssue(normalizedIssue);
                    },
                    onMouseMove: updateTooltipPosition,
                    onMouseLeave: () => {
                      setHoveredIssue(null);
                      // Reset position when leaving to prevent flickering on next hover
                      setTooltipPosition({ x: 0, y: 0 });
                    },
                  }
                : {
                    // If border is hidden, prevent tooltip and make it non-interactive
                    onMouseEnter: () => {},
                    onMouseMove: () => {},
                    onMouseLeave: () => {},
                  };

              const childStyle = (child.props as any).style || {};
              const finalStyle = isBorderVisible
                ? childStyle
                : { ...childStyle, pointerEvents: "none" as const };

              return React.cloneElement(child as React.ReactElement<any>, {
                style: finalStyle,
                onClick: (e: React.MouseEvent) => {
                  e.preventDefault();
                  e.stopPropagation();

                  // Debounce rapid clicks to prevent lag
                  if (clickDebounceRef.current) {
                    clearTimeout(clickDebounceRef.current);
                  }

                  clickDebounceRef.current = setTimeout(() => {
                    // Hide tooltip immediately when clicking
                    setHoveredIssue(null);
                    // Reset position when hiding
                    setTooltipPosition({ x: 0, y: 0 });

                    // Toggle selection: if clicking the same issue, deselect it
                    if (selectedIssueId === issue.id) {
                      setSelectedIssueId(null);
                      setSelectedSentenceRange(null);
                      scrollToIssueRef.current = null;
                      return;
                    }

                    // Determine which tab this issue belongs to
                    const issueType =
                      issue?.type || issue?.metadata?.category || "";
                    let targetTab: CriterionKey | "overview" = activeTab;

                    if (
                      issueType === "vocabulary" ||
                      issueType === "lexical-resource" ||
                      issueType.includes("lexical")
                    ) {
                      targetTab = "lexical";
                    } else if (
                      issueType === "grammar" ||
                      issueType === "grammar-accuracy" ||
                      issueType.includes("grammar")
                    ) {
                      targetTab = "grammar";
                    } else if (
                      issueType === "task-response" ||
                      issueType.includes("task")
                    ) {
                      targetTab = "task";
                    } else if (
                      issueType === "coherence-cohesion" ||
                      issueType === "coherence" ||
                      issueType.includes("coherence")
                    ) {
                      targetTab = "coherence";
                    }

                    // For lexical and grammar tabs, we need to find the sentence analysis ID
                    // because they use sa-lexical-... or sa-... format instead of issue.id
                    let targetIssueId = issue.id;
                    if (targetTab === "lexical" || targetTab === "grammar") {
                      // Try to find matching sentence analysis by position
                      const issueStart = issue?.position?.start ?? -1;
                      const issueEnd = issue?.position?.end ?? -1;

                      // Also try to get position from metadata if available
                      const originalSentence =
                        issue?.metadata?.originalSentence;
                      let searchStart = issueStart;
                      let searchEnd = issueEnd;

                      if (originalSentence && currentAnswer) {
                        const sentenceIndex =
                          currentAnswer.indexOf(originalSentence);
                        if (sentenceIndex >= 0) {
                          searchStart = sentenceIndex;
                          searchEnd = sentenceIndex + originalSentence.length;
                        }
                      }

                      if (searchStart >= 0 && searchEnd > searchStart) {
                        // Get sentence analysis data for the target tab
                        const { detail: tabData } =
                          getCriterionBundle(targetTab);
                        const sentenceAnalysis =
                          tabData?.sentenceAnalysis || [];

                        // Find sentence analysis item that contains or overlaps with this issue
                        // Try exact match first, then overlap
                        let matchingIndex = -1;
                        let bestMatch = -1;
                        let bestOverlap = 0;

                        for (
                          let idx = 0;
                          idx < sentenceAnalysis.length;
                          idx++
                        ) {
                          const sa = sentenceAnalysis[idx];
                          const saStart = sa?.position?.start ?? -1;
                          const saEnd = sa?.position?.end ?? -1;

                          if (saStart >= 0 && saEnd > saStart) {
                            // Check for exact containment (issue is within sentence)
                            if (searchStart >= saStart && searchEnd <= saEnd) {
                              matchingIndex = idx;
                              break; // Found exact match, stop searching
                            }

                            // Check for overlap
                            const overlapStart = Math.max(searchStart, saStart);
                            const overlapEnd = Math.min(searchEnd, saEnd);
                            if (overlapEnd > overlapStart) {
                              const overlapSize = overlapEnd - overlapStart;
                              if (overlapSize > bestOverlap) {
                                bestOverlap = overlapSize;
                                bestMatch = idx;
                              }
                            }
                          }
                        }

                        if (matchingIndex < 0 && bestMatch >= 0) {
                          matchingIndex = bestMatch;
                        }

                        if (matchingIndex >= 0) {
                          const sa = sentenceAnalysis[matchingIndex];
                          const saStart = sa?.position?.start ?? matchingIndex;
                          const saEnd = sa?.position?.end ?? matchingIndex;
                          if (targetTab === "lexical") {
                            targetIssueId = `sa-lexical-${matchingIndex}-${saStart}-${saEnd}`;
                          } else if (targetTab === "grammar") {
                            targetIssueId = `sa-${matchingIndex}-${saStart}-${saEnd}`;
                          }
                        }
                      }
                    }

                    // Mark that we're scrolling to an issue to prevent reset
                    isScrollingToIssueRef.current = true;
                    scrollToIssueRef.current = targetIssueId;

                    // Switch tab first if needed, then select issue
                    if (targetTab !== activeTab) {
                      // Set flag before switching tab
                      isScrollingToIssueRef.current = true;
                      scrollToIssueRef.current = targetIssueId;
                      setActiveTab(targetTab);
                      // Wait for tab to switch and render before selecting issue
                      setTimeout(() => {
                        // For lexical/grammar, select by targetIssueId (sentence analysis ID)
                        // For others, select by issue
                        if (
                          targetTab === "lexical" ||
                          targetTab === "grammar"
                        ) {
                          setSelectedIssueId(targetIssueId);
                          // Get full sentence range, not just issue position
                          const range = getSentenceRangeForIssue(
                            issue,
                            currentAnswer
                          );
                          setSelectedSentenceRange(range);
                        } else {
                          selectIssueAndSentence(issue);
                        }
                      }, 100);
                    } else {
                      // Select issue immediately if already on correct tab
                      isScrollingToIssueRef.current = true;
                      scrollToIssueRef.current = targetIssueId;
                      // For lexical/grammar, select by targetIssueId (sentence analysis ID)
                      // For others, select by issue
                      if (targetTab === "lexical" || targetTab === "grammar") {
                        setSelectedIssueId(targetIssueId);
                        // Get full sentence range, not just issue position
                        const range = getSentenceRangeForIssue(
                          issue,
                          currentAnswer
                        );
                        setSelectedSentenceRange(range);
                      } else {
                        selectIssueAndSentence(issue);
                      }
                    }
                  }, 10); // 10ms debounce for faster response
                },
                ...mouseHandlers,
              });
            }
          }
        }
        return child;
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    selectedIssueId,
    selectedSentenceRange,
    selectIssueAndSentence,
    updateTooltipPosition,
  ]);

  // renderStatsSection and renderIssueDetails are now provided by components

  // Helper to handle sentence selection
  const handleSentenceSelect = (
    id: string | null,
    range: {
      start: number;
      end: number;
      text: string;
    } | null
  ) => {
    setSelectedIssueId(id);
    setSelectedSentenceRange(range);
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case "overview":
        return (
          <div className="space-y-4">
            {/* Overall Feedback */}
            <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                Overall Feedback
              </h3>
              <div className="text-gray-800 leading-relaxed text-base">
                {apiResponse?.overall?.overallFeedback ||
                  "No overall feedback available"}
              </div>
            </div>

            {/* Issues Summary */}
            <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                Issues Summary
              </h3>
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-red-600">
                    {
                      allIssues.filter((issue) => issue.severity === "high")
                        .length
                    }
                  </div>
                  <div className="text-sm text-gray-600">High Priority</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-yellow-600">
                    {
                      allIssues.filter((issue) => issue.severity === "medium")
                        .length
                    }
                  </div>
                  <div className="text-sm text-gray-600">Medium Priority</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">
                    {
                      allIssues.filter((issue) => issue.severity === "low")
                        .length
                    }
                  </div>
                  <div className="text-sm text-gray-600">Low Priority</div>
                </div>
              </div>
            </div>

            {/* Issue Categories */}
            <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                Issue Categories
              </h3>
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center">
                  <div className="text-xl font-bold text-amber-600">
                    {
                      allIssues.filter((issue) =>
                        issue.type.includes("grammar")
                      ).length
                    }
                  </div>
                  <div className="text-sm text-gray-600">Grammar</div>
                </div>
                <div className="text-center">
                  <div className="text-xl font-bold text-purple-600">
                    {
                      allIssues.filter((issue) =>
                        issue.type.includes("vocabulary")
                      ).length
                    }
                  </div>
                  <div className="text-sm text-gray-600">Vocabulary</div>
                </div>
                <div className="text-center">
                  <div className="text-xl font-bold text-purple-600">
                    {
                      allIssues.filter((issue) =>
                        issue.type.includes("paraphrase")
                      ).length
                    }
                  </div>
                  <div className="text-sm text-gray-600">Paraphrase</div>
                </div>
              </div>
            </div>
          </div>
        );

      case "task": {
        const { detail: taskData, feedback: taskFeedback } =
          getCriterionBundle("task");
        const taskScore = apiResponse?.overall?.scores?.taskResponse ?? null;
        const primaryFeedback =
          taskData?.overallFeedback ||
          taskFeedback?.feedback ||
          "No task response feedback available.";
        const additionalFeedback =
          taskFeedback?.feedback && taskFeedback.feedback !== primaryFeedback
            ? taskFeedback.feedback
            : null;
        const taskIssues: any[] = taskData?.issues ?? [];
        return (
          <div className="space-y-4">
            {/* Band Score & Overall Feedback */}
            <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
              <div className="flex flex-wrap justify-between gap-3 items-start mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-1">
                    Task Response
                  </h3>
                  {taskFeedback?.score && (
                    <div className="text-sm text-gray-500 font-medium">
                      {taskFeedback.score}
                    </div>
                  )}
                </div>
              </div>
              <div className="space-y-3 text-gray-700 leading-relaxed text-base">
                <p>{primaryFeedback}</p>
                {additionalFeedback && (
                  <div className="p-4 bg-gradient-to-r from-emerald-50 to-emerald-100/50 border border-emerald-200 rounded-lg text-sm shadow-sm">
                    {additionalFeedback}
                  </div>
                )}
              </div>
            </div>

            {/* Prefer Sentence Analysis (Lexical-style); fallback to Issues */}
            <SentenceAnalysis
              analysis={taskData?.sentenceAnalysis}
              accent="emerald"
              selectedIssueId={selectedIssueId}
              onSelectIssue={handleSentenceSelect}
            />

            {taskData?.paragraphs && taskData.paragraphs.length > 0 && (
              <TaskParagraphAnalysis
                paragraphs={taskData.paragraphs}
                issues={taskIssues}
                essayParagraphs={apiResponse?.essayStructure?.paragraphs ?? []}
                selectedIssueId={selectedIssueId}
                onSelectIssue={selectIssueAndSentence}
              />
            )}

            {(!taskData?.sentenceAnalysis ||
              taskData.sentenceAnalysis.length === 0) &&
              (!taskData?.paragraphs || taskData.paragraphs.length === 0) &&
              taskIssues.length > 0 && (
                <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
                  <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                    <span className="text-xl">🔍</span>
                    Specific Issues
                  </h4>
                  <div className="space-y-4">
                    {mergeIssuesBySentence(
                      taskIssues,
                      currentAnswer,
                      getSentenceRangeForIssue
                    ).map((group: any, index: number) => {
                      const first = group.issues[0];
                      const isSelectedGroup = group.issues.some(
                        (i: any) => i.id === selectedIssueId
                      );
                      return (
                        <div
                          key={index}
                          data-issue-id={first.id}
                          className={`bg-gradient-to-r from-emerald-50 to-white border-l-4 border-emerald-400 p-4 rounded-lg cursor-pointer transition-all duration-200 shadow-sm ${
                            isSelectedGroup
                              ? "bg-gradient-to-r from-emerald-100 to-emerald-50 ring-2 ring-emerald-300 shadow-md"
                              : "hover:bg-gradient-to-r hover:from-emerald-100 hover:to-emerald-50 hover:shadow-md"
                          }`}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();

                            // Debounce rapid clicks to prevent lag
                            if (clickDebounceRef.current) {
                              clearTimeout(clickDebounceRef.current);
                            }

                            clickDebounceRef.current = setTimeout(() => {
                              // Toggle selection: if clicking the same issue, deselect it
                              if (selectedIssueId === first.id) {
                                setSelectedIssueId(null);
                                setSelectedSentenceRange(null);
                                scrollToIssueRef.current = null;
                                return;
                              }

                              // Mark that we're scrolling to an issue
                              isScrollingToIssueRef.current = true;
                              scrollToIssueRef.current = first.id;

                              // Select immediately for faster response
                              selectIssueAndSentence(first);
                            }, 10); // 10ms debounce for faster response
                          }}
                        >
                          <div className="flex flex-wrap gap-2 items-center mb-3">
                            {group.issues.map((it: any) => (
                              <React.Fragment key={it.id}>
                                <span
                                  className="text-white px-3 py-1 rounded text-xs font-bold"
                                  style={{
                                    backgroundColor: getIssueTypeColor(it.type),
                                  }}
                                >
                                  {it.metadata?.category || it.type}
                                </span>
                                {it.qualityLevel && (
                                  <QualityLevelBadge
                                    level={it.qualityLevel}
                                    size="sm"
                                  />
                                )}
                              </React.Fragment>
                            ))}
                          </div>
                          <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
                            <div className="text-gray-700 leading-relaxed text-sm">
                              {first.metadata?.originalSentence &&
                              first.metadata?.correctedSentence
                                ? renderTextComparison(
                                    first.metadata.originalSentence,
                                    first.metadata.correctedSentence
                                  )
                                : renderTextComparison(
                                    first.position.text,
                                    first.correction.suggestedText
                                  )}
                            </div>
                          </div>
                          {isSelectedGroup && (
                            <div className="space-y-4 mt-3 transition-opacity duration-300">
                              {group.issues.map((issue: Issue) => (
                                <IssueDetails key={issue.id} issue={issue} />
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

            {/* Strengths */}
            {taskData?.strengths && taskData.strengths.length > 0 && (
              <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
                <h4 className="text-lg font-semibold mb-4 text-emerald-700 flex items-center gap-2">
                  <span className="text-2xl">✅</span>
                  Strengths
                </h4>
                <ul className="space-y-3">
                  {taskData.strengths.map((strength: string, index: number) => (
                    <li key={index} className="flex items-start gap-3">
                      <span className="text-emerald-500 mt-1.5 text-lg">•</span>
                      <span className="text-gray-700 leading-relaxed">
                        {strength}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Weaknesses */}
            {taskData?.weaknesses && taskData.weaknesses.length > 0 && (
              <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
                <h4 className="text-lg font-semibold mb-4 text-red-700 flex items-center gap-2">
                  <span className="text-2xl">❌</span>
                  Weaknesses
                </h4>
                <ul className="space-y-3">
                  {taskData.weaknesses.map(
                    (weakness: string, index: number) => (
                      <li key={index} className="flex items-start gap-3">
                        <span className="text-red-500 mt-1.5 text-lg">•</span>
                        <span className="text-gray-700 leading-relaxed">
                          {weakness}
                        </span>
                      </li>
                    )
                  )}
                </ul>
              </div>
            )}

            <StatsSection
              stats={taskData?.stats}
              title="📊 Thống kê Task Response"
              emptyFallback="Không có thống kê chi tiết cho tiêu chí này."
            />
          </div>
        );
      }

      case "coherence": {
        const { detail: coherenceData, feedback: coherenceFeedback } =
          getCriterionBundle("coherence");
        const coherenceScore =
          apiResponse?.overall?.scores?.coherenceCohesion ?? null;
        const primaryFeedback =
          coherenceData?.overallFeedback ||
          coherenceFeedback?.feedback ||
          "No coherence feedback available.";
        const additionalFeedback =
          coherenceFeedback?.feedback &&
          coherenceFeedback.feedback !== primaryFeedback
            ? coherenceFeedback.feedback
            : null;
        const coherenceIssues: any[] = coherenceData?.issues ?? [];
        return (
          <div className="space-y-4">
            {/* Band Score & Overall Feedback */}
            <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
              <div className="flex flex-wrap justify-between gap-3 items-start mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-1">
                    Coherence
                  </h3>
                  {coherenceFeedback?.score && (
                    <div className="text-sm text-gray-500 font-medium">
                      {coherenceFeedback.score}
                    </div>
                  )}
                </div>
              </div>
              <div className="space-y-3 text-gray-700 leading-relaxed text-base">
                <p>{primaryFeedback}</p>
                {additionalFeedback && (
                  <div className="p-4 bg-gradient-to-r from-blue-50 to-blue-100/50 border border-blue-200 rounded-lg text-sm shadow-sm">
                    {additionalFeedback}
                  </div>
                )}
              </div>
            </div>

            {/* Prefer Sentence Analysis (Lexical-style); fallback to Issues */}
            <SentenceAnalysis
              analysis={coherenceData?.sentenceAnalysis}
              accent="blue"
              selectedIssueId={selectedIssueId}
              onSelectIssue={handleSentenceSelect}
            />
            {(!coherenceData?.sentenceAnalysis ||
              coherenceData.sentenceAnalysis.length === 0) &&
              coherenceIssues.length > 0 && (
                <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
                  <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                    <span className="text-xl">🔍</span>
                    Specific Issues
                  </h4>
                  <div className="space-y-4">
                    {mergeIssuesBySentence(
                      coherenceIssues,
                      currentAnswer,
                      getSentenceRangeForIssue
                    ).map((group: any, index: number) => {
                      const first = group.issues[0];
                      const isSelectedGroup = group.issues.some(
                        (i: any) => i.id === selectedIssueId
                      );
                      return (
                        <div
                          key={index}
                          data-issue-id={first.id}
                          className={`bg-gradient-to-r from-blue-50 to-white border-l-4 border-blue-400 p-4 rounded-lg cursor-pointer transition-all duration-200 shadow-sm ${
                            isSelectedGroup
                              ? "bg-gradient-to-r from-blue-100 to-blue-50 ring-2 ring-blue-300 shadow-md"
                              : "hover:bg-gradient-to-r hover:from-blue-100 hover:to-blue-50 hover:shadow-md"
                          }`}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();

                            // Debounce rapid clicks to prevent lag
                            if (clickDebounceRef.current) {
                              clearTimeout(clickDebounceRef.current);
                            }

                            clickDebounceRef.current = setTimeout(() => {
                              // Toggle selection: if clicking the same issue, deselect it
                              if (selectedIssueId === first.id) {
                                setSelectedIssueId(null);
                                setSelectedSentenceRange(null);
                                scrollToIssueRef.current = null;
                                return;
                              }

                              // Mark that we're scrolling to an issue
                              isScrollingToIssueRef.current = true;
                              scrollToIssueRef.current = first.id;

                              // Select immediately for faster response
                              selectIssueAndSentence(first);
                            }, 10); // 10ms debounce for faster response
                          }}
                        >
                          <div className="flex flex-wrap gap-2 items-center mb-3">
                            {group.issues.map((it: any) => (
                              <React.Fragment key={it.id}>
                                <span
                                  className="text-white px-3 py-1 rounded text-xs font-bold"
                                  style={{
                                    backgroundColor: getIssueTypeColor(it.type),
                                  }}
                                >
                                  {it.metadata?.category || it.type}
                                </span>
                                {it.qualityLevel && (
                                  <QualityLevelBadge
                                    level={it.qualityLevel}
                                    size="sm"
                                  />
                                )}
                              </React.Fragment>
                            ))}
                          </div>
                          <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
                            <div className="text-gray-700 leading-relaxed text-sm">
                              {first.metadata?.originalSentence &&
                              first.metadata?.correctedSentence
                                ? renderTextComparison(
                                    first.metadata.originalSentence,
                                    first.metadata.correctedSentence
                                  )
                                : renderTextComparison(
                                    first.position.text,
                                    first.correction.suggestedText
                                  )}
                            </div>
                          </div>
                          {isSelectedGroup && (
                            <div className="space-y-4 mt-3 transition-opacity duration-300">
                              {group.issues.map((issue: Issue) => (
                                <IssueDetails key={issue.id} issue={issue} />
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

            {/* Strengths */}
            {coherenceData?.strengths && coherenceData.strengths.length > 0 && (
              <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
                <h4 className="text-lg font-semibold mb-4 text-emerald-700 flex items-center gap-2">
                  <span className="text-2xl">✅</span>
                  Strengths
                </h4>
                <ul className="space-y-3">
                  {coherenceData.strengths.map(
                    (strength: string, index: number) => (
                      <li key={index} className="flex items-start gap-3">
                        <span className="text-emerald-500 mt-1.5 text-lg">
                          •
                        </span>
                        <span className="text-gray-700 leading-relaxed">
                          {strength}
                        </span>
                      </li>
                    )
                  )}
                </ul>
              </div>
            )}

            {/* Weaknesses */}
            {coherenceData?.weaknesses &&
              coherenceData.weaknesses.length > 0 && (
                <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
                  <h4 className="text-lg font-semibold mb-4 text-red-700 flex items-center gap-2">
                    <span className="text-2xl">❌</span>
                    Weaknesses
                  </h4>
                  <ul className="space-y-3">
                    {coherenceData.weaknesses.map(
                      (weakness: string, index: number) => (
                        <li key={index} className="flex items-start gap-3">
                          <span className="text-red-500 mt-1.5 text-lg">•</span>
                          <span className="text-gray-700 leading-relaxed">
                            {weakness}
                          </span>
                        </li>
                      )
                    )}
                  </ul>
                </div>
              )}
            <StatsSection
              stats={coherenceData?.stats}
              title="📊 Thống kê Coherence & Cohesion"
              emptyFallback="Không có thống kê chi tiết cho tiêu chí này."
            />
          </div>
        );
      }

      case "lexical": {
        const { detail: lexicalData, feedback: lexicalFeedback } =
          getCriterionBundle("lexical");
        const lexicalScore =
          apiResponse?.overall?.scores?.lexicalResource ?? null;
        const primaryFeedback =
          lexicalData?.overallFeedback ||
          lexicalFeedback?.feedback ||
          "No lexical resource feedback available.";
        const additionalFeedback =
          lexicalFeedback?.feedback &&
          lexicalFeedback.feedback !== primaryFeedback
            ? lexicalFeedback.feedback
            : null;
        return (
          <div className="space-y-4">
            {/* Band Score & Overall Feedback */}
            <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
              <div className="flex flex-wrap justify-between gap-3 items-start mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-1">
                    Lexical Resource
                  </h3>
                  {lexicalFeedback?.score && (
                    <div className="text-sm text-gray-500 font-medium">
                      {lexicalFeedback.score}
                    </div>
                  )}
                </div>
              </div>
              <div className="space-y-3 text-gray-700 leading-relaxed text-base">
                <p>{primaryFeedback}</p>
                {additionalFeedback && (
                  <div className="p-4 bg-gradient-to-r from-purple-50 to-purple-100/50 border border-purple-200 rounded-lg text-sm shadow-sm">
                    {additionalFeedback}
                  </div>
                )}
              </div>
            </div>

            {/* Sentence Analysis */}
            <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
              <h4 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <span className="text-xl">🔍</span>
                Sentence Analysis
              </h4>
              <div className="space-y-4">
                {(lexicalData?.sentenceAnalysis || []).map(
                  (sa: any, index: number) => {
                    // Include index in key to ensure uniqueness even if positions overlap
                    const sid = `sa-lexical-${index}-${
                      sa?.position?.start ?? index
                    }-${sa?.position?.end ?? index}`;
                    const reactKey = `${sid}-${index}`;
                    const isSelected = selectedIssueId === sid;
                    // Determine background color based on qualityLevel
                    const qualityColor =
                      sa?.qualityLevel != null
                        ? getQualityColor(sa.qualityLevel)
                        : undefined;
                    return (
                      <div
                        key={reactKey}
                        data-issue-id={sid}
                        className={`border-l-4 border-purple-400 p-4 rounded-lg cursor-pointer transition-all duration-200 shadow-sm ${
                          isSelected
                            ? "ring-2 ring-purple-300 shadow-md"
                            : "hover:shadow-md"
                        }`}
                        style={{
                          backgroundColor: qualityColor
                            ? isSelected
                              ? `color-mix(in srgb, ${qualityColor} 85%, white)`
                              : qualityColor
                            : isSelected
                            ? "rgb(243 232 255)" // purple-100
                            : "rgb(250 245 255)", // purple-50
                        }}
                        onClick={() => {
                          const next = selectedIssueId === sid ? null : sid;
                          setSelectedIssueId(next);
                          if (next === null) {
                            setSelectedSentenceRange(null);
                          } else if (sa?.position) {
                            setSelectedSentenceRange({
                              start: sa.position.start,
                              end: sa.position.end,
                              text: sa.position.text || "",
                            });
                          }
                        }}
                      >
                        <div className="flex justify-between items-center mb-3">
                          <span className="bg-gradient-to-r from-purple-500 to-purple-600 text-white px-3 py-1 rounded-md text-xs font-semibold shadow-sm">
                            {sa?.issues &&
                            Array.isArray(sa.issues) &&
                            sa.issues.length > 0
                              ? sa.issues.join(", ")
                              : `Sentence ${index + 1}`}
                          </span>
                          <div className="flex items-center gap-2">
                            {sa?.qualityLevel != null && (
                              <SeverityBadge
                                severity={getQualitySeverity(sa.qualityLevel)}
                                size="sm"
                              />
                            )}
                            {typeof sa?.qualityScore === "number" && (
                              <span className="px-3 py-1 rounded text-sm font-bold bg-blue-100 text-blue-800">
                                Score {sa.qualityScore.toFixed(2)}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="mb-3">
                          <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
                            <div className="text-gray-700 leading-relaxed text-sm">
                              {sa?.originalSentence && sa?.improvedSentence
                                ? renderTextComparison(
                                    sa.originalSentence,
                                    sa.improvedSentence
                                  )
                                : sa?.originalSentence || sa?.position?.text}
                            </div>
                          </div>
                        </div>

                        {isSelected && (
                          <>
                            {sa?.paraphraseSuggestions &&
                              sa.paraphraseSuggestions.length > 0 && (
                                <div className="mb-3">
                                  <div className="text-sm font-semibold text-gray-600 mb-1">
                                    Paraphrase Suggestions:
                                  </div>
                                  <ul className="space-y-2">
                                    {sa.paraphraseSuggestions.map(
                                      (p: any, i: number) => (
                                        <li
                                          key={i}
                                          className="text-sm text-gray-700"
                                        >
                                          <div className="flex flex-wrap gap-2 items-center">
                                            <span className="bg-gray-100 text-gray-800 px-2 py-0.5 rounded text-xs">
                                              {p.originalPhrase}
                                            </span>
                                            <span className="text-gray-500">
                                              →
                                            </span>
                                            <span className="bg-green-100 text-green-800 px-2 py-0.5 rounded text-xs">
                                              {p.suggestedPhrase}
                                            </span>
                                          </div>
                                          {p.explanation && (
                                            <div className="text-xs text-gray-500 mt-1">
                                              {p.explanation}
                                            </div>
                                          )}
                                          {p.alternativeOptions &&
                                            p.alternativeOptions.length > 0 && (
                                              <div className="flex flex-wrap gap-2 mt-1">
                                                {p.alternativeOptions.map(
                                                  (alt: string, ai: number) => (
                                                    <span
                                                      key={ai}
                                                      className="bg-orange-100 text-orange-800 px-2 py-0.5 rounded text-xs"
                                                    >
                                                      {alt}
                                                    </span>
                                                  )
                                                )}
                                              </div>
                                            )}
                                        </li>
                                      )
                                    )}
                                  </ul>
                                </div>
                              )}

                            {sa?.wordChoiceErrors &&
                              sa.wordChoiceErrors.length > 0 && (
                                <div className="mb-3">
                                  <div className="text-sm font-semibold text-gray-600 mb-1">
                                    Word Choice:
                                  </div>
                                  <ul className="space-y-1">
                                    {sa.wordChoiceErrors.map(
                                      (w: any, wi: number) => (
                                        <li
                                          key={wi}
                                          className="text-sm text-gray-700"
                                        >
                                          <span className="bg-red-100 text-red-800 px-2 py-0.5 rounded text-xs mr-2">
                                            {w.incorrectWord}
                                          </span>
                                          <span className="text-gray-500">
                                            →
                                          </span>
                                          <span className="bg-green-100 text-green-800 px-2 py-0.5 rounded text-xs ml-2">
                                            {w.correctWord}
                                          </span>
                                          {w.explanation && (
                                            <div className="text-xs text-gray-500 mt-1">
                                              {w.explanation}
                                            </div>
                                          )}
                                        </li>
                                      )
                                    )}
                                  </ul>
                                </div>
                              )}

                            {sa?.collocationImprovements &&
                              sa.collocationImprovements.length > 0 && (
                                <div className="mb-3">
                                  <div className="text-sm font-semibold text-gray-600 mb-1">
                                    Collocation Improvements:
                                  </div>
                                  <ul className="space-y-1">
                                    {sa.collocationImprovements.map(
                                      (c: any, ci: number) => (
                                        <li
                                          key={ci}
                                          className="text-sm text-gray-700"
                                        >
                                          <span className="bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded text-xs mr-2">
                                            {c.weakCollocation}
                                          </span>
                                          <span className="text-gray-500">
                                            →
                                          </span>
                                          <span className="bg-blue-100 text-blue-800 px-2 py-0.5 rounded text-xs ml-2">
                                            {c.strongCollocation}
                                          </span>
                                          {c.explanation && (
                                            <div className="text-xs text-gray-500 mt-1">
                                              {c.explanation}
                                            </div>
                                          )}
                                        </li>
                                      )
                                    )}
                                  </ul>
                                </div>
                              )}

                            {sa?.explanation && (
                              <div className="mb-1">
                                <div className="text-sm font-semibold text-gray-600 mb-1">
                                  Explanation:
                                </div>
                                <div className="text-gray-700 text-sm leading-relaxed">
                                  {sa.explanation}
                                </div>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    );
                  }
                )}
              </div>
            </div>

            {/* Strengths */}
            {lexicalData?.strengths && lexicalData.strengths.length > 0 && (
              <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
                <h4 className="text-lg font-semibold mb-4 text-emerald-700 flex items-center gap-2">
                  <span className="text-2xl">✅</span>
                  Strengths
                </h4>
                <ul className="space-y-3">
                  {lexicalData.strengths.map(
                    (strength: string, index: number) => (
                      <li key={index} className="flex items-start gap-3">
                        <span className="text-emerald-500 mt-1.5 text-lg">
                          •
                        </span>
                        <span className="text-gray-700 leading-relaxed">
                          {strength}
                        </span>
                      </li>
                    )
                  )}
                </ul>
              </div>
            )}

            {/* Weaknesses */}
            {lexicalData?.weaknesses && lexicalData.weaknesses.length > 0 && (
              <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
                <h4 className="text-lg font-semibold mb-4 text-red-700 flex items-center gap-2">
                  <span className="text-2xl">❌</span>
                  Weaknesses
                </h4>
                <ul className="space-y-3">
                  {lexicalData.weaknesses.map(
                    (weakness: string, index: number) => (
                      <li key={index} className="flex items-start gap-3">
                        <span className="text-red-500 mt-1.5 text-lg">•</span>
                        <span className="text-gray-700 leading-relaxed">
                          {weakness}
                        </span>
                      </li>
                    )
                  )}
                </ul>
              </div>
            )}

            <StatsSection
              stats={lexicalData?.stats}
              title="📊 Thống kê Lexical Resource"
              emptyFallback="Không có thống kê chi tiết cho tiêu chí này."
            />
          </div>
        );
      }

      case "grammar": {
        const { detail: grammarData, feedback: grammarFeedback } =
          getCriterionBundle("grammar");
        const grammarScore =
          apiResponse?.overall?.scores?.grammarAccuracy ?? null;
        const primaryFeedback =
          grammarData?.overallFeedback ||
          grammarFeedback?.feedback ||
          "No grammar feedback available.";
        const additionalFeedback =
          grammarFeedback?.feedback &&
          grammarFeedback.feedback !== primaryFeedback
            ? grammarFeedback.feedback
            : null;
        return (
          <div className="space-y-4">
            {/* Band Score & Overall Feedback */}
            <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
              <div className="flex flex-wrap justify-between gap-3 items-start mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-1">
                    Grammatical Range & Accuracy
                  </h3>
                  {grammarFeedback?.score && (
                    <div className="text-sm text-gray-500 font-medium">
                      {grammarFeedback.score}
                    </div>
                  )}
                </div>
              </div>
              <div className="space-y-3 text-gray-700 leading-relaxed text-base">
                <p>{primaryFeedback}</p>
                {additionalFeedback && (
                  <div className="p-4 bg-gradient-to-r from-amber-50 to-amber-100/50 border border-amber-200 rounded-lg text-sm shadow-sm">
                    {additionalFeedback}
                  </div>
                )}
              </div>
            </div>

            {/* Sentence Analysis (Lexical-style) */}
            <SentenceAnalysis
              analysis={grammarData?.sentenceAnalysis}
              accent="amber"
              showQualityScore={false}
              selectedIssueId={selectedIssueId}
              onSelectIssue={handleSentenceSelect}
            />

            {/* Strengths */}
            {grammarData?.strengths && grammarData.strengths.length > 0 && (
              <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
                <h4 className="text-lg font-semibold mb-4 text-emerald-700 flex items-center gap-2">
                  <span className="text-2xl">✅</span>
                  Strengths
                </h4>
                <ul className="space-y-3">
                  {grammarData.strengths.map(
                    (strength: string, index: number) => (
                      <li key={index} className="flex items-start gap-3">
                        <span className="text-emerald-500 mt-1.5 text-lg">
                          •
                        </span>
                        <span className="text-gray-700 leading-relaxed">
                          {strength}
                        </span>
                      </li>
                    )
                  )}
                </ul>
              </div>
            )}

            {/* Weaknesses */}
            {grammarData?.weaknesses && grammarData.weaknesses.length > 0 && (
              <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
                <h4 className="text-lg font-semibold mb-4 text-red-700 flex items-center gap-2">
                  <span className="text-2xl">❌</span>
                  Weaknesses
                </h4>
                <ul className="space-y-3">
                  {grammarData.weaknesses.map(
                    (weakness: string, index: number) => (
                      <li key={index} className="flex items-start gap-3">
                        <span className="text-red-500 mt-1.5 text-lg">•</span>
                        <span className="text-gray-700 leading-relaxed">
                          {weakness}
                        </span>
                      </li>
                    )
                  )}
                </ul>
              </div>
            )}

            {/* Grammar Stats */}
            {grammarData?.stats && (
              <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
                <h4 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <span className="text-xl">📊</span>
                  Grammar Statistics
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Total Sentences:</span>
                      <span className="font-semibold">
                        {grammarData.stats.totalSentences}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Complex Sentences:</span>
                      <span className="font-semibold">
                        {grammarData.stats.complexSentences}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Error Rate:</span>
                      <span className="font-semibold">
                        {grammarData.stats.errorRate}%
                      </span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-600">
                        Avg Sentence Length:
                      </span>
                      <span className="font-semibold">
                        {grammarData.stats.averageSentenceLength}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Total Errors:</span>
                      <span className="font-semibold">
                        {grammarData.stats.totalErrors}
                      </span>
                    </div>
                  </div>
                </div>

                {grammarData.stats.structureTypes &&
                  grammarData.stats.structureTypes.length > 0 && (
                    <div className="mt-4">
                      <div className="text-sm font-semibold text-gray-600 mb-2">
                        Structure Types Used:
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {grammarData.stats.structureTypes.map(
                          (type: string, index: number) => (
                            <span
                              key={index}
                              className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs"
                            >
                              {type}
                            </span>
                          )
                        )}
                      </div>
                    </div>
                  )}

                {grammarData.stats.tenseVariety &&
                  grammarData.stats.tenseVariety.length > 0 && (
                    <div className="mt-4">
                      <div className="text-sm font-semibold text-gray-600 mb-2">
                        Tense Variety:
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {grammarData.stats.tenseVariety.map(
                          (tense: string, index: number) => (
                            <span
                              key={index}
                              className="bg-green-100 text-green-800 px-2 py-1 rounded text-xs"
                            >
                              {tense}
                            </span>
                          )
                        )}
                      </div>
                    </div>
                  )}
              </div>
            )}
          </div>
        );
      }

      default:
        return <div>Select a tab to view analysis</div>;
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-100 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-3 sm:px-4 md:px-6 py-3 sm:py-4 flex-shrink-0 z-10">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-base sm:text-lg md:text-xl font-bold text-gray-800">
              <Link href="/" className="text-blue-600">
                Writing
              </Link>
              <span className="text-gray-400">/</span>
              <Link
                href={`/writing/${title.toLowerCase()}`}
                className="truncate"
              >
                {title}
              </Link>
            </div>
            <div className="text-xs sm:text-sm text-gray-600 truncate">
              {lessonName} - {testName}
            </div>
          </div>

          <div className="flex flex-col gap-2 w-full sm:w-auto">
            <div className="flex items-center justify-between gap-2 sm:gap-3 flex-wrap">
              {/* Overall Score Display (desktop / tablet) */}
              <div className="hidden sm:flex items-center gap-2 sm:gap-3 bg-gray-50 px-3 md:px-4 py-1.5 sm:py-2 rounded-2xl border border-gray-100 shadow-sm flex-shrink-0">
                <div
                  className="relative w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center flex-shrink-0"
                  style={{
                    background: `conic-gradient(#3B82F6 0deg, #3B82F6 ${
                      (overallScore / 9) * 360
                    }deg, #E5E7EB ${
                      (overallScore / 9) * 360
                    }deg, #E5E7EB 360deg)`,
                  }}
                >
                  <div className="absolute w-7 h-7 sm:w-8 sm:h-8 bg-white rounded-full flex items-center justify-center shadow-sm">
                    <span className="text-xs sm:text-sm font-bold text-gray-800">
                      {overallScore.toFixed(1)}
                    </span>
                  </div>
                </div>
                <div className="flex flex-col items-center sm:items-start leading-tight">
                  <div className="text-[11px] sm:text-xs font-semibold text-gray-800">
                    Overall
                  </div>
                  <div className="text-[10px] sm:text-xs text-gray-500">
                    Band Score
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (pathname.includes("writing/task1/results")) {
                      router.push("/writing/task1");
                    } else if (pathname.includes("writing/task2/results")) {
                      router.push("/writing/task2");
                    } else {
                      router.push("/");
                    }
                  }}
                  className="px-2 sm:px-3 md:px-4 py-1.5 sm:py-2 bg-white border border-gray-200 hover:bg-gray-50 active:bg-gray-100 text-gray-700 rounded-xl transition-colors flex items-center gap-1 sm:gap-2 text-xs sm:text-sm touch-manipulation min-h-[36px] sm:min-h-[40px]"
                >
                  <svg
                    className="w-3 h-3 sm:w-4 sm:h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M10 19l-7-7m0 0l7-7m-7 7h18"
                    />
                  </svg>
                  <span className="hidden sm:inline">Quay lại</span>
                </button>

                <button
                  type="button"
                  className="px-2 sm:px-3 md:px-4 py-1.5 sm:py-2 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white rounded-xl transition-colors flex items-center gap-1 sm:gap-2 text-xs sm:text-sm shadow-sm touch-manipulation min-h-[36px] sm:min-h-[40px]"
                >
                  <svg
                    className="w-3 h-3 sm:w-4 sm:h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                  <span className="hidden sm:inline">Export</span>
                </button>
              </div>
            </div>

            {/* Detail Scores on mobile */}
            <div
              className="sm:hidden flex items-center gap-2 overflow-x-auto hide-scrollbar w-full rounded-2xl border border-blue-50 bg-gradient-to-r from-white to-blue-50/40 px-4 py-2.5 shadow-inner snap-x snap-mandatory"
              style={{
                scrollSnapType: "x mandatory",
                WebkitOverflowScrolling: "touch",
              }}
            >
              {mobileScoreDetails.map((detail) => (
                <div
                  key={`mobile-score-${detail.key}`}
                  className="text-center flex flex-col items-center flex-shrink-0 snap-center"
                  style={{
                    minWidth: "calc((100% - 32px) / 5)",
                    scrollSnapAlign: "center",
                  }}
                >
                  <div
                    className="relative w-10 h-10 rounded-full flex items-center justify-center shadow-sm mx-auto"
                    style={getScoreArcStyle(detail.color, detail.value)}
                  >
                    <div className="absolute w-7 h-7 bg-white rounded-full flex items-center justify-center">
                      <span className="text-[11px] font-bold text-gray-800">
                        {formatScore(detail.value)}
                      </span>
                    </div>
                  </div>
                  <span className="text-[11px] text-gray-600 mt-1 whitespace-nowrap">
                    {detail.label}
                  </span>
                </div>
              ))}
            </div>

            {/* Section toggle - Only on mobile */}
            <div className="md:hidden w-full space-y-2">
              <div className="relative flex items-center rounded-2xl border border-gray-200 bg-white p-1 shadow-sm">
                {(["essay", "analysis"] as const).map((mode) => {
                  const isActive = viewMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setViewMode(mode)}
                      className={`flex-1 px-3 py-2.5 text-xs sm:text-sm font-semibold rounded-xl transition-all touch-manipulation min-h-[44px] flex items-center justify-center ${
                        isActive
                          ? "bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-md active:scale-[0.98]"
                          : "text-gray-600 active:bg-gray-50"
                      }`}
                    >
                      {mode === "essay" ? "Your essay" : "Detail analysis"}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content - Layout depends on Task type */}
      {isTask1 ? (
        // Task 1 Layout: 3-column (Images | Essay | Analysis)
        <div
          className="flex-1 flex flex-col md:flex-row overflow-hidden min-h-0 relative"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {/* Left Sidebar - Question on top, Images below */}
          <div
            className={`${
              viewMode === "analysis" ? "hidden md:flex" : "flex"
            } w-full md:w-64 xl:w-72 bg-gradient-to-b from-gray-50 to-white border-b md:border-b-0 md:border-r border-gray-200 flex-col flex-shrink-0 h-[40vh] md:h-full md:max-h-none`}
          >
            {/* Question Section - Top */}
            {apiResponse?.prompt && (
              <div className="px-3 sm:px-4 py-3 sm:py-4 border-b border-gray-200 bg-white flex-shrink-0">
                <h3 className="text-xs sm:text-sm font-semibold text-gray-800 mb-2">
                  Question
                </h3>
                <p className="text-xs sm:text-sm text-gray-700 leading-relaxed">
                  {apiResponse.prompt}
                </p>
              </div>
            )}
            {/* Images Section - Below */}
            <div className="px-3 sm:px-4 py-2 sm:py-3 border-b border-gray-200 bg-white flex-shrink-0">
              <h3 className="text-xs sm:text-sm font-semibold text-gray-800">
                Reference Image
              </h3>
            </div>
            <div
              className="flex-1 overflow-y-auto p-2 sm:p-3 md:p-4 space-y-2 sm:space-y-3 md:space-y-4 min-h-0"
              style={{ WebkitOverflowScrolling: "touch" }}
            >
              {apiResponse?.imageUrls &&
                apiResponse.imageUrls.map((imageUrl: string, index: number) => {
                  let fullImageUrl: string;
                  if (imageUrl.startsWith("http")) {
                    fullImageUrl = imageUrl;
                  } else {
                    // Use Next.js API route to proxy image requests
                    fullImageUrl = `/api/writing/images/${imageUrl}`;
                  }
                  return (
                    <div
                      key={index}
                      className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden hover:shadow-md transition-shadow duration-200 cursor-pointer"
                      onClick={() => setSelectedImageIndex(index)}
                    >
                      <img
                        src={fullImageUrl}
                        alt={`Task 1 reference image ${index + 1}`}
                        className="w-full h-auto object-contain"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          const container = target.parentElement;
                          if (container) {
                            container.innerHTML = `
                            <div class="p-6 text-center text-sm text-gray-500">
                              <p>Failed to load image</p>
                            </div>
                          `;
                          }
                        }}
                      />
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Middle Column - Essay */}
          <div
            className={`${
              viewMode === "analysis" ? "hidden md:flex" : "flex"
            } flex-1 md:flex-[0.95] lg:flex-[1.0] xl:flex-[1.05] bg-white border-b md:border-b-0 md:border-r border-gray-200 flex-col min-w-0 md:min-w-[350px] min-h-0 h-full md:h-auto`}
          >
            <div className="px-3 sm:px-4 md:px-6 py-3 sm:py-4 border-b border-gray-200 bg-white flex-shrink-0">
              <h2 className="text-base sm:text-lg font-semibold text-gray-800">
                Your essay
              </h2>
            </div>
            <div
              className="flex-1 overflow-y-auto p-3 sm:p-4 md:p-6 min-h-0"
              style={{ WebkitOverflowScrolling: "touch" }}
            >
              <div className="prose max-w-none">
                {currentAnswer ? (
                  <div className="text-gray-800 leading-relaxed text-base whitespace-pre-wrap">
                    {highlightTextWithIssuesWithHandlers(
                      currentAnswer,
                      getFilteredIssuesForActiveTab()
                    )}
                  </div>
                ) : (
                  <div className="text-gray-500 text-base">
                    No essay content available
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column - Analysis & Feedback */}
          <div
            className={`${
              viewMode === "essay" ? "hidden md:flex" : "flex"
            } w-full bg-gray-50 flex-col min-h-0 flex-1 md:flex-[1.05] lg:flex-[1.15] xl:flex-[1.2] md:min-w-[360px] max-w-full`}
          >
            {/* Analysis Header */}
            <div className="px-3 sm:px-4 md:px-6 py-3 sm:py-4 border-b border-gray-200 bg-white flex-shrink-0">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base sm:text-lg font-semibold text-gray-800">
                    Detailed analysis
                  </h2>
                  {/* <div className="text-sm text-gray-600 mt-1">
                  {apiResponse?.overall?.stats?.totalIssues || 0} lỗi được phát
                  hiện
                </div> */}
                </div>
                {/* <button
                onClick={() => setShowAnalysis(!showAnalysis)}
                className="px-2 sm:px-3 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors flex items-center gap-1 sm:gap-2 text-xs sm:text-sm"
              >
                <svg
                  className={`w-4 h-4 transition-transform ${
                    showAnalysis ? "rotate-180" : ""
                  }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
                {showAnalysis ? "Ẩn" : "Hiện"}
              </button> */}
              </div>
            </div>

            {showAnalysis && (
              <div className="flex flex-col flex-1 min-h-0 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-300">
                {/* Score Cards */}
                <div className="px-3 sm:px-4 md:px-6 py-3 sm:py-4 bg-white border-b border-gray-200 flex-shrink-0 hidden sm:block">
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
                    {scoreDetails.map((detail) => (
                      <div
                        key={`desktop-score-${detail.key}`}
                        className="text-center"
                      >
                        <div
                          className="relative w-14 h-14 md:w-16 md:h-16 mx-auto mb-1 sm:mb-2 rounded-full flex items-center justify-center"
                          style={getScoreArcStyle(detail.color, detail.value)}
                        >
                          <div className="absolute w-10 h-10 md:w-12 md:h-12 bg-white rounded-full flex items-center justify-center">
                            <span className="text-xs sm:text-sm font-bold text-gray-800">
                              {formatScore(detail.value)}
                            </span>
                          </div>
                        </div>
                        <div className="text-xs text-gray-600">
                          {detail.label}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Tabs - Redesigned */}
                <div className="px-3 sm:px-4 md:px-6 pt-3 sm:pt-4 pb-0 bg-white border-b border-gray-200 flex-shrink-0">
                  <div
                    className="relative flex gap-0.5 overflow-x-auto overflow-y-hidden hide-scrollbar justify-center items-center"
                    ref={tabsContainerRef}
                  >
                    {TABS.map((tab) => {
                      const isActive = activeTab === tab.key;
                      const tabColors: Record<
                        string,
                        {
                          active: string;
                          inactive: string;
                          hover: string;
                          bg: string;
                        }
                      > = {
                        lexical: {
                          active: "text-purple-600",
                          inactive: "text-gray-500",
                          hover: "hover:text-purple-500 hover:bg-purple-50/50",
                          bg: "bg-purple-50",
                        },
                        grammar: {
                          active: "text-amber-600",
                          inactive: "text-gray-500",
                          hover: "hover:text-amber-500 hover:bg-amber-50/50",
                          bg: "bg-amber-50",
                        },
                        task: {
                          active: "text-emerald-600",
                          inactive: "text-gray-500",
                          hover:
                            "hover:text-emerald-500 hover:bg-emerald-50/50",
                          bg: "bg-emerald-50",
                        },
                        coherence: {
                          active: "text-blue-600",
                          inactive: "text-gray-500",
                          hover: "hover:text-blue-500 hover:bg-blue-50/50",
                          bg: "bg-blue-50",
                        },
                      };
                      const colors = tabColors[tab.key] || tabColors.lexical;
                      return (
                        <button
                          key={tab.key}
                          ref={(el) => {
                            tabButtonRefs.current[tab.key] = el;
                          }}
                          onClick={() => {
                            if (tab.key !== activeTab) {
                              setIsTabChanging(true);
                              setSelectedIssueId(null);
                              setSelectedSentenceRange(null);
                              scrollToIssueRef.current = null;
                              // Reduce delay to prevent janky animation
                              setTimeout(() => {
                                setActiveTab(tab.key);
                                // Reset tab changing flag immediately after tab change
                                requestAnimationFrame(() => {
                                  setIsTabChanging(false);
                                });
                              }, 50);
                            }
                          }}
                          className={`relative px-3 sm:px-3 md:px-4 py-2.5 sm:py-2.5 text-xs sm:text-sm font-medium rounded-t-lg transition-all duration-300 ease-out transform flex-shrink-0 tab-enter touch-manipulation min-h-[44px] flex items-center justify-center ${
                            isActive
                              ? `${colors.active} ${colors.bg} scale-100 tab-active-pulse`
                              : `${colors.inactive} ${colors.hover} scale-100 hover:scale-[1.02] hover:transition-transform hover:duration-200 active:scale-95`
                          }`}
                        >
                          <span className="relative z-10 block whitespace-nowrap">
                            {tab.label}
                          </span>
                        </button>
                      );
                    })}
                    {/* Animated Sliding Indicator */}
                    <div
                      className="absolute bottom-0 h-0.5 rounded-full transition-all duration-500 ease-out"
                      style={{
                        left: `${indicatorStyle.left}px`,
                        width: `${indicatorStyle.width}px`,
                        backgroundColor: indicatorStyle.color,
                        boxShadow: indicatorStyle.shadow,
                        transformOrigin: "left center",
                      }}
                    />
                  </div>
                </div>

                {/* Tab Content */}
                <div
                  ref={tabContentRef}
                  className="flex-1 overflow-y-auto p-3 sm:p-4 md:p-6 bg-gradient-to-b from-gray-50/30 to-white min-h-0"
                  style={{ WebkitOverflowScrolling: "touch" }}
                >
                  <div className="space-y-4 sm:space-y-5 tab-content-enter">
                    {renderTabContent()}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        // Task 2 Layout: 2-column (Essay | Analysis) - Original layout
        <div
          className="flex-1 flex flex-col lg:flex-row overflow-hidden min-h-0 relative"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {/* Left Column - Essay Content */}
          <div
            className={`${
              viewMode === "analysis" ? "hidden md:flex" : "flex"
            } flex-1 bg-white border-b lg:border-b-0 lg:border-r border-gray-200 flex-col min-w-0 min-h-0 h-[50vh] lg:h-auto`}
          >
            {/* Prompt Section */}
            {apiResponse?.prompt && (
              <div className="px-3 sm:px-4 md:px-6 py-3 sm:py-4 border-b border-gray-200 bg-gray-50">
                <h3 className="text-xs sm:text-sm font-semibold text-gray-700 mb-2">
                  Question
                </h3>
                <p className="text-gray-800 leading-relaxed text-sm sm:text-base">
                  {apiResponse.prompt}
                </p>
              </div>
            )}

            {/* Essay Header */}
            <div className="px-3 sm:px-4 md:px-6 py-3 sm:py-4 border-b border-gray-200 bg-white">
              <h2 className="text-base sm:text-lg font-semibold text-gray-800">
                Your essay
              </h2>
            </div>

            {/* Essay Content */}
            <div
              className="flex-1 overflow-y-auto p-3 sm:p-4 md:p-6 min-h-0"
              style={{ WebkitOverflowScrolling: "touch" }}
            >
              <div className="prose max-w-none">
                {currentAnswer ? (
                  <div className="text-gray-800 leading-relaxed text-base whitespace-pre-wrap">
                    {highlightTextWithIssuesWithHandlers(
                      currentAnswer,
                      getFilteredIssuesForActiveTab()
                    )}
                  </div>
                ) : (
                  <div className="text-gray-500 text-base">
                    No essay content available
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column - Analysis & Feedback - Larger */}
          <div
            className={`${
              viewMode === "essay" ? "hidden md:flex" : "flex"
            } w-full lg:w-1/2 bg-gray-50 flex-col flex-shrink-0 min-h-0 flex-1 lg:flex-none lg:h-auto`}
          >
            {/* Analysis Header */}
            <div className="px-3 sm:px-4 md:px-6 py-3 sm:py-4 border-b border-gray-200 bg-white flex-shrink-0">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base sm:text-lg font-semibold text-gray-800">
                    Detailed analysis
                  </h2>
                </div>
                {/* <button
                  onClick={() => setShowAnalysis(!showAnalysis)}
                  className="px-2 sm:px-3 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors flex items-center gap-1 sm:gap-2 text-xs sm:text-sm"
                >
                  <svg
                    className={`w-4 h-4 transition-transform ${
                      showAnalysis ? "rotate-180" : ""
                    }`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                  {showAnalysis ? "Ẩn" : "Hiện"}
                </button> */}
              </div>
            </div>

            {showAnalysis && (
              <div className="flex flex-col flex-1 min-h-0 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-300">
                {/* Score Cards */}
                <div className="px-3 sm:px-4 md:px-6 py-3 sm:py-4 bg-white border-b border-gray-200 hidden sm:block">
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 md:gap-4">
                    {scoreDetails.map((detail) => (
                      <div
                        key={`desktop-score-secondary-${detail.key}`}
                        className="text-center"
                      >
                        <div
                          className="relative w-14 h-14 md:w-16 md:h-16 mx-auto mb-1 sm:mb-2 rounded-full flex items-center justify-center"
                          style={getScoreArcStyle(detail.color, detail.value)}
                        >
                          <div className="absolute w-10 h-10 md:w-12 md:h-12 bg-white rounded-full flex items-center justify-center">
                            <span className="text-xs sm:text-sm font-bold text-gray-800">
                              {formatScore(detail.value)}
                            </span>
                          </div>
                        </div>
                        <div className="text-xs text-gray-600">
                          {detail.label}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Tabs - Redesigned */}
                <div className="px-3 sm:px-4 md:px-6 pt-3 sm:pt-4 pb-0 bg-white border-b border-gray-200 flex-shrink-0">
                  <div
                    className="relative flex gap-0.5 overflow-x-auto overflow-y-hidden hide-scrollbar justify-center items-center"
                    ref={tabsContainerRef}
                  >
                    {TABS.map((tab) => {
                      const isActive = activeTab === tab.key;
                      const tabColors: Record<
                        string,
                        {
                          active: string;
                          inactive: string;
                          hover: string;
                          bg: string;
                        }
                      > = {
                        lexical: {
                          active: "text-purple-600",
                          inactive: "text-gray-500",
                          hover: "hover:text-purple-500 hover:bg-purple-50/50",
                          bg: "bg-purple-50",
                        },
                        grammar: {
                          active: "text-amber-600",
                          inactive: "text-gray-500",
                          hover: "hover:text-amber-500 hover:bg-amber-50/50",
                          bg: "bg-amber-50",
                        },
                        task: {
                          active: "text-emerald-600",
                          inactive: "text-gray-500",
                          hover:
                            "hover:text-emerald-500 hover:bg-emerald-50/50",
                          bg: "bg-emerald-50",
                        },
                        coherence: {
                          active: "text-blue-600",
                          inactive: "text-gray-500",
                          hover: "hover:text-blue-500 hover:bg-blue-50/50",
                          bg: "bg-blue-50",
                        },
                      };
                      const colors = tabColors[tab.key] || tabColors.lexical;
                      return (
                        <button
                          key={tab.key}
                          ref={(el) => {
                            tabButtonRefs.current[tab.key] = el;
                          }}
                          onClick={() => {
                            // Deselect issue when switching tabs manually
                            if (tab.key !== activeTab) {
                              setIsTabChanging(true);
                              setSelectedIssueId(null);
                              setSelectedSentenceRange(null);
                              scrollToIssueRef.current = null;
                              // Reduce delay to prevent janky animation
                              setTimeout(() => {
                                setActiveTab(tab.key);
                                // Scroll to top of tab content
                                if (tabContentRef.current) {
                                  tabContentRef.current.scrollTop = 0;
                                }
                                // Reset tab changing flag immediately after tab change
                                requestAnimationFrame(() => {
                                  setIsTabChanging(false);
                                });
                              }, 50);
                            }
                          }}
                          className={`relative px-2 sm:px-3 md:px-4 py-2 sm:py-2.5 text-xs sm:text-sm font-medium rounded-t-lg transition-all duration-300 ease-out transform flex-shrink-0 tab-enter ${
                            isActive
                              ? `${colors.active} ${colors.bg} scale-100 tab-active-pulse`
                              : `${colors.inactive} ${colors.hover} scale-100 hover:scale-[1.02] hover:transition-transform hover:duration-200`
                          }`}
                        >
                          <span className="relative z-10 block whitespace-nowrap">
                            {tab.label}
                          </span>
                        </button>
                      );
                    })}
                    {/* Animated Sliding Indicator */}
                    <div
                      className="absolute bottom-0 h-0.5 rounded-full transition-all duration-500 ease-out"
                      style={{
                        left: `${indicatorStyle.left}px`,
                        width: `${indicatorStyle.width}px`,
                        backgroundColor: indicatorStyle.color,
                        boxShadow: indicatorStyle.shadow,
                        transformOrigin: "left center",
                      }}
                    />
                  </div>
                </div>

                {/* Tab Content */}
                <div
                  ref={tabContentRef}
                  className="flex-1 overflow-y-auto p-3 sm:p-4 md:p-6 bg-gradient-to-b from-gray-50/30 to-white min-h-0"
                  style={{ WebkitOverflowScrolling: "touch" }}
                >
                  <div className="max-w-4xl mx-auto space-y-4 sm:space-y-5 tab-content-enter">
                    {renderTabContent()}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      {/* Image Zoom Popup */}
      {selectedImageIndex !== null && apiResponse?.imageUrls && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in duration-300"
          onClick={() => setSelectedImageIndex(null)}
        >
          <div
            className="relative max-w-[95vw] sm:max-w-[90vw] max-h-[95vh] sm:max-h-[90vh] flex items-center justify-center p-2 sm:p-4"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            <button
              onClick={() => setSelectedImageIndex(null)}
              className="absolute -top-10 sm:-top-12 right-0 sm:right-0 text-white hover:text-gray-300 transition-colors p-1.5 sm:p-2 rounded-full hover:bg-white/10"
              aria-label="Close image"
            >
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>

            {/* Navigation Buttons */}
            {apiResponse.imageUrls.length > 1 && (
              <>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedImageIndex(
                      selectedImageIndex > 0
                        ? selectedImageIndex - 1
                        : apiResponse.imageUrls.length - 1
                    );
                  }}
                  className="absolute left-2 sm:left-4 text-white hover:text-gray-300 transition-colors p-2 sm:p-3 rounded-full hover:bg-white/10 bg-black/30 backdrop-blur-sm"
                  aria-label="Previous image"
                >
                  <svg
                    className="w-5 h-5 sm:w-6 sm:h-6"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M15 19l-7-7 7-7"
                    />
                  </svg>
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedImageIndex(
                      selectedImageIndex < apiResponse.imageUrls.length - 1
                        ? selectedImageIndex + 1
                        : 0
                    );
                  }}
                  className="absolute right-2 sm:right-4 text-white hover:text-gray-300 transition-colors p-2 sm:p-3 rounded-full hover:bg-white/10 bg-black/30 backdrop-blur-sm"
                  aria-label="Next image"
                >
                  <svg
                    className="w-5 h-5 sm:w-6 sm:h-6"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                </button>
              </>
            )}

            {/* Image Counter */}
            {apiResponse.imageUrls.length > 1 && (
              <div className="absolute top-2 sm:top-4 left-1/2 transform -translate-x-1/2 text-white bg-black/50 backdrop-blur-sm px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm">
                {selectedImageIndex + 1} / {apiResponse.imageUrls.length}
              </div>
            )}

            {/* Zoomed Image */}
            <img
              src={
                apiResponse.imageUrls[selectedImageIndex].startsWith("http")
                  ? apiResponse.imageUrls[selectedImageIndex]
                  : `/api/writing/images/${apiResponse.imageUrls[selectedImageIndex]}`
              }
              alt={`Task 1 reference image ${selectedImageIndex + 1}`}
              className="max-w-full max-h-[95vh] sm:max-h-[90vh] object-contain rounded-lg shadow-2xl zoom-in-95"
            />
          </div>
        </div>
      )}
      {hoveredIssue && tooltipPosition.x > 0 && tooltipPosition.y > 0 && (
        <div
          ref={tooltipRef}
          className="fixed z-50 max-w-md pointer-events-none transition-opacity duration-150 ease-out"
          style={{
            left: `${tooltipPosition.x}px`,
            top: `${tooltipPosition.y}px`,
            transform: "translateY(-8px)",
            opacity: hoveredIssue ? 1 : 0,
            willChange: "transform, opacity, left, top",
          }}
          onMouseDown={(e) => {
            // Prevent tooltip from interfering with clicks
            e.preventDefault();
            e.stopPropagation();
          }}
        >
          <div className="shadow-xl border border-gray-200 rounded-xl p-4 backdrop-blur-sm bg-white/95 transition-all duration-200 ease-out max-w-sm">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span
                className="px-2 py-0.5 rounded-md text-xs font-bold text-white shadow-sm"
                style={{
                  backgroundColor: getIssueTypeColor(hoveredIssue.type),
                }}
              >
                {hoveredIssue.metadata?.category || hoveredIssue.type}
              </span>
              {hoveredIssue.qualityLevel && (
                <QualityLevelBadge
                  level={hoveredIssue.qualityLevel}
                  size="sm"
                />
              )}
              {hoveredIssue.severity && (
                <SeverityBadge severity={hoveredIssue.severity} size="sm" />
              )}
              {hoveredIssue.metadata?.bandLevel && (
                <span className="text-xs font-semibold text-gray-500">
                  Band {hoveredIssue.metadata.bandLevel}
                </span>
              )}
            </div>

            {/* Explanation */}
            {hoveredIssue.correction?.explanation && (
              <div className="text-sm text-gray-800 leading-relaxed font-medium mb-2">
                {hoveredIssue.correction.explanation}
              </div>
            )}

            {/* Rule */}
            {(hoveredIssue.correction?.rule || hoveredIssue.metadata?.rule) && (
              <div className="mb-2 text-xs text-gray-600">
                {hoveredIssue.correction?.rule && (
                  <div>Rule: {hoveredIssue.correction.rule}</div>
                )}
                {hoveredIssue.metadata?.rule && (
                  <div>Guideline: {hoveredIssue.metadata.rule}</div>
                )}
              </div>
            )}

            {/* Correction/Improvement */}
            {hoveredIssue.correction?.suggestedText && (
              <div className="mb-2 bg-green-50 p-2 rounded border border-green-100">
                <div className="text-xs font-semibold text-green-800 mb-1">
                  Suggestion:
                </div>
                <div className="text-sm text-green-900">
                  {hoveredIssue.correction.suggestedText}
                </div>
              </div>
            )}

            {/* Examples from correction */}
            {hoveredIssue.correction?.examples &&
              hoveredIssue.correction.examples.length > 0 && (
                <div className="mt-2 border-t border-gray-100 pt-2">
                  <div className="text-xs font-semibold text-gray-600 mb-1">
                    Examples:
                  </div>
                  <ul className="space-y-1">
                    {hoveredIssue.correction.examples
                      .slice(0, 3)
                      .map((example: string, exIndex: number) => (
                        <li
                          key={exIndex}
                          className="flex items-start gap-2 text-xs text-gray-600"
                        >
                          <span className="text-gray-400 mt-0.5">•</span>
                          <span>{example}</span>
                        </li>
                      ))}
                  </ul>
                </div>
              )}

            {/* Examples from metadata */}
            {hoveredIssue.metadata?.examples &&
              hoveredIssue.metadata.examples.length > 0 && (
                <div className="mt-2 border-t border-gray-100 pt-2">
                  <div className="text-xs font-semibold text-gray-600 mb-1">
                    Reference Examples:
                  </div>
                  <ul className="space-y-1">
                    {hoveredIssue.metadata.examples
                      .slice(0, 3)
                      .map((example: string, exIndex: number) => (
                        <li
                          key={exIndex}
                          className="flex items-start gap-2 text-xs text-gray-600"
                        >
                          <span className="text-gray-400 mt-0.5">•</span>
                          <span>{example}</span>
                        </li>
                      ))}
                  </ul>
                </div>
              )}

            {/* Alternatives */}
            {hoveredIssue.correction?.alternatives &&
              hoveredIssue.correction.alternatives.length > 0 && (
                <div className="mt-2 border-t border-gray-100 pt-2">
                  <div className="text-xs font-semibold text-gray-600 mb-1">
                    Alternatives:
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {hoveredIssue.correction.alternatives
                      .slice(0, 5)
                      .map((alt: string, altIndex: number) => (
                        <span
                          key={altIndex}
                          className="bg-blue-100 text-blue-800 px-2 py-0.5 rounded text-xs"
                        >
                          {alt}
                        </span>
                      ))}
                  </div>
                </div>
              )}
          </div>
        </div>
      )}
    </div>
  );
};

export default WritingResutl;
