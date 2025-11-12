/**
 * Quality Level Constants
 * Định nghĩa các mức độ chất lượng và mapping tương ứng
 */

export const QUALITY_LEVELS = {
  POOR: "poor",
  LOW: "low",
  MEDIUM: "medium",
  HIGH: "high",
  EXCELLENT: "excellent",
} as const;

export type QualityLevel = (typeof QUALITY_LEVELS)[keyof typeof QUALITY_LEVELS];

/**
 * Màu highlight cho từng mức độ chất lượng
 */
export const QUALITY_COLORS: Record<QualityLevel, string> = {
  [QUALITY_LEVELS.POOR]: "#FFE6E6", // Light red
  [QUALITY_LEVELS.LOW]: "#FFF3E0", // Light orange
  [QUALITY_LEVELS.MEDIUM]: "#FFF8E1", // Light amber
  [QUALITY_LEVELS.HIGH]: "#E8F5E9", // Light green
  [QUALITY_LEVELS.EXCELLENT]: "#E3F2FD", // Light blue
} as const;

/**
 * Mức độ nghiêm trọng (severity) cho từng quality level
 */
export const QUALITY_SEVERITY: Record<QualityLevel, string> = {
  [QUALITY_LEVELS.POOR]: "high",
  [QUALITY_LEVELS.LOW]: "high",
  [QUALITY_LEVELS.MEDIUM]: "medium",
  [QUALITY_LEVELS.HIGH]: "low",
  [QUALITY_LEVELS.EXCELLENT]: "very-low",
} as const;

/**
 * Mô tả cho từng mức độ chất lượng
 */
export const QUALITY_DESCRIPTIONS: Record<QualityLevel, string> = {
  [QUALITY_LEVELS.POOR]: "Needs significant improvement",
  [QUALITY_LEVELS.LOW]: "Below average, needs improvement",
  [QUALITY_LEVELS.MEDIUM]: "Average, some improvement needed",
  [QUALITY_LEVELS.HIGH]: "Good quality, minor improvements",
  [QUALITY_LEVELS.EXCELLENT]: "Excellent quality",
} as const;

const QUALITY_LEVEL_ALIASES: Record<string, QualityLevel> = {
  // String enum values (from backend JSON - already lowercase)
  [QUALITY_LEVELS.POOR]: QUALITY_LEVELS.POOR, // "poor"
  [QUALITY_LEVELS.LOW]: QUALITY_LEVELS.LOW, // "low"
  [QUALITY_LEVELS.MEDIUM]: QUALITY_LEVELS.MEDIUM, // "medium"
  [QUALITY_LEVELS.HIGH]: QUALITY_LEVELS.HIGH, // "high"
  [QUALITY_LEVELS.EXCELLENT]: QUALITY_LEVELS.EXCELLENT, // "excellent"
  // Numeric enum values (0-4 from QualityLevel enum: Poor=0, Low=1, Medium=2, High=3, Excellent=4)
  "0": QUALITY_LEVELS.POOR,
  "1": QUALITY_LEVELS.LOW,
  "2": QUALITY_LEVELS.MEDIUM,
  "3": QUALITY_LEVELS.HIGH,
  "4": QUALITY_LEVELS.EXCELLENT,
};

export function normalizeQualityLevel(
  qualityLevel?: string | number | null
): QualityLevel | null {
  if (qualityLevel === null || qualityLevel === undefined) {
    return null;
  }

  const key = String(qualityLevel).trim().toLowerCase();
  return QUALITY_LEVEL_ALIASES[key] ?? null;
}

/**
 * Helper functions để lấy thông tin từ quality level
 */
export function getQualityColor(qualityLevel?: string | number | null): string {
  const level = normalizeQualityLevel(qualityLevel);
  if (!level) return "#F5F5F5"; // Default light gray
  return QUALITY_COLORS[level] || "#F5F5F5";
}

export function getQualitySeverity(
  qualityLevel?: string | number | null
): string {
  const level = normalizeQualityLevel(qualityLevel);
  if (!level) return "medium";
  return QUALITY_SEVERITY[level] || "medium";
}

export function getQualityDescription(
  qualityLevel?: string | number | null
): string {
  const level = normalizeQualityLevel(qualityLevel);
  if (!level) return "Unknown quality";
  return QUALITY_DESCRIPTIONS[level] || "Unknown quality";
}

/**
 * Màu badge cho từng loại issue
 */
export const ISSUE_TYPE_COLORS: Record<string, string> = {
  grammar: "#EF4444", // Red
  "grammar-accuracy": "#EF4444", // Red
  vocabulary: "#F59E0B", // Orange
  "lexical-resource": "#F59E0B", // Orange
  paraphrase: "#F59E0B", // Orange
  coherence: "#10B981", // Green
  "coherence-cohesion": "#10B981", // Green
  "task-response": "#3B82F6", // Blue
  default: "#6B7280", // Gray
} as const;

export function getIssueTypeColor(issueType?: string | null): string {
  if (!issueType) return ISSUE_TYPE_COLORS.default;
  const type = issueType.toLowerCase();

  // Tìm key phù hợp
  for (const [key, color] of Object.entries(ISSUE_TYPE_COLORS)) {
    if (type.includes(key)) {
      return color;
    }
  }

  return ISSUE_TYPE_COLORS.default;
}
