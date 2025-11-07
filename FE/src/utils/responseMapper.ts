/**
 * Response Mapper Utilities
 * Map API response items với qualityLevel và loại bỏ band scores
 */

import { getQualityColor, getQualitySeverity, getQualityDescription } from '@/constants/qualityLevels';

/**
 * Map analysis item từ API response
 * Thêm highlightColor, severity, description dựa trên qualityLevel
 * Loại bỏ các band score fields
 */
export function mapAnalysisItem(item: any) {
  if (!item) return item;

  const qualityLevel = item.qualityLevel?.toLowerCase();

  return {
    ...item,
    // Thêm các fields mới dựa trên qualityLevel
    highlightColor: getQualityColor(qualityLevel),
    severity: getQualitySeverity(qualityLevel),
    qualityDescription: getQualityDescription(qualityLevel),
    
    // Loại bỏ các band score fields (set undefined để xóa)
    bandScore: undefined,
    relevanceScore: undefined,
    effectivenessScore: undefined,
    positionScore: undefined,
    developmentScore: undefined,
    structureScore: undefined,
    flowScore: undefined,
    clarityScore: undefined,
    bandRange: undefined
  };
}

/**
 * Map array of analysis items
 */
export function mapAnalysisItems(items: any[]): any[] {
  if (!Array.isArray(items)) return [];
  return items.map(mapAnalysisItem);
}

/**
 * Map issues từ criteriaDetails
 */
export function mapCriteriaIssues(criteriaDetails: any): any {
  if (!criteriaDetails) return criteriaDetails;

  const mapped: any = {};

  for (const [criteriaKey, criteriaData] of Object.entries(criteriaDetails)) {
    if (typeof criteriaData === 'object' && criteriaData !== null) {
      mapped[criteriaKey] = {
        ...(criteriaData as any),
        issues: mapAnalysisItems((criteriaData as any).issues || [])
      };
    }
  }

  return mapped;
}

/**
 * Map toàn bộ API response
 */
export function mapGradingResponse(response: any): any {
  if (!response) return response;

  return {
    ...response,
    // Map issues trong essayStructure
    essayStructure: response.essayStructure ? {
      ...response.essayStructure,
      paragraphs: (response.essayStructure.paragraphs || []).map((para: any) => ({
        ...para,
        sentences: (para.sentences || []).map((sent: any) => ({
          ...sent,
          issues: mapAnalysisItems(sent.issues || [])
        }))
      }))
    } : undefined,
    
    // Map issues trong criteriaDetails
    criteriaDetails: mapCriteriaIssues(response.criteriaDetails)
  };
}

/**
 * Helper để lấy tất cả issues từ response
 */
export function extractAllIssues(response: any): any[] {
  const issues: any[] = [];

  // Extract từ essayStructure
  if (response?.essayStructure?.paragraphs) {
    response.essayStructure.paragraphs.forEach((para: any) => {
      para.sentences?.forEach((sent: any) => {
        if (sent.issues) {
          issues.push(...sent.issues);
        }
      });
    });
  }

  // Extract từ criteriaDetails
  if (response?.criteriaDetails) {
    Object.values(response.criteriaDetails).forEach((criteria: any) => {
      if (criteria?.issues) {
        issues.push(...criteria.issues);
      }
    });
  }

  return issues;
}

/**
 * Filter issues theo quality level
 */
export function filterIssuesByQuality(issues: any[], qualityLevels: string[]): any[] {
  if (!Array.isArray(issues) || !Array.isArray(qualityLevels)) return issues;
  
  const normalizedLevels = qualityLevels.map(l => l.toLowerCase());
  return issues.filter(issue => {
    const level = issue.qualityLevel?.toLowerCase();
    return level && normalizedLevels.includes(level);
  });
}

/**
 * Group issues theo quality level
 */
export function groupIssuesByQuality(issues: any[]): Record<string, any[]> {
  if (!Array.isArray(issues)) return {};

  const grouped: Record<string, any[]> = {
    poor: [],
    low: [],
    medium: [],
    high: [],
    excellent: []
  };

  issues.forEach(issue => {
    const level = issue.qualityLevel?.toLowerCase() || 'medium';
    if (grouped[level]) {
      grouped[level].push(issue);
    } else {
      grouped.medium.push(issue);
    }
  });

  return grouped;
}

/**
 * Get statistics về quality levels
 */
export function getQualityStats(issues: any[]): Record<string, number> {
  const grouped = groupIssuesByQuality(issues);
  
  return {
    poor: grouped.poor.length,
    low: grouped.low.length,
    medium: grouped.medium.length,
    high: grouped.high.length,
    excellent: grouped.excellent.length,
    total: issues.length
  };
}

