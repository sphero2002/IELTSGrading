/**
 * Quality Level Badge Component
 * Hiển thị badge cho quality level với màu sắc tương ứng
 */

import React from 'react';
import {
  getQualityColor,
  getQualitySeverity,
  getQualityDescription,
  normalizeQualityLevel
} from '@/constants/qualityLevels';
import { cn } from '@/lib/utils';

export interface QualityLevelBadgeProps {
  level: string | number;
  showDescription?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const sizeClasses = {
  sm: 'px-2 py-0.5 text-xs',
  md: 'px-3 py-1 text-sm',
  lg: 'px-4 py-1.5 text-base'
};

export function QualityLevelBadge({
  level,
  showDescription = false,
  size = 'md',
  className
}: QualityLevelBadgeProps) {
  const normalizedLevel = normalizeQualityLevel(level) ?? String(level).toLowerCase();
  const color = getQualityColor(level);
  const description = getQualityDescription(level);
  const severity = getQualitySeverity(level);
  const displayLabel = typeof normalizedLevel === 'string'
    ? normalizedLevel.replace(/-/g, ' ')
    : String(normalizedLevel);

  // Tính màu text dựa trên background color
  const getTextColor = (bgColor: string) => {
    // Chuyển hex sang RGB
    const r = parseInt(bgColor.slice(1, 3), 16);
    const g = parseInt(bgColor.slice(3, 5), 16);
    const b = parseInt(bgColor.slice(5, 7), 16);
    
    // Tính độ sáng
    const brightness = (r * 299 + g * 587 + b * 114) / 1000;
    
    // Nếu background sáng thì dùng text tối
    return brightness > 128 ? '#1F2937' : '#FFFFFF';
  };

  const textColor = getTextColor(color);

  return (
    <div className={cn('inline-flex items-center gap-2', className)}>
      <span
        className={cn(
          'font-bold rounded capitalize',
          sizeClasses[size]
        )}
        style={{
          backgroundColor: color,
          color: textColor
        }}
      >
        {displayLabel}
      </span>
      {showDescription && (
        <span className="text-sm text-gray-600">
          {description}
        </span>
      )}
    </div>
  );
}

export interface QualityIndicatorProps {
  level: string | number;
  showLabel?: boolean;
  size?: number;
  className?: string;
}

/**
 * Quality Indicator - Hiển thị dạng dot/circle indicator
 */
export function QualityIndicator({
  level,
  showLabel = true,
  size = 12,
  className
}: QualityIndicatorProps) {
  const normalizedLevel = normalizeQualityLevel(level) ?? String(level).toLowerCase();
  const color = getQualityColor(level);
  const description = getQualityDescription(level);

  return (
    <div className={cn('inline-flex items-center gap-2', className)}>
      <div
        className="rounded-full"
        style={{
          width: size,
          height: size,
          backgroundColor: color,
          border: '2px solid rgba(0,0,0,0.1)'
        }}
      />
      {showLabel && (
        <span className="text-sm text-gray-700 capitalize">
          {typeof normalizedLevel === 'string'
            ? normalizedLevel.replace(/-/g, ' ')
            : String(normalizedLevel)}
        </span>
      )}
    </div>
  );
}

export interface SeverityBadgeProps {
  severity: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Severity Badge - Hiển thị severity level
 */
export function SeverityBadge({
  severity,
  size = 'md',
  className
}: SeverityBadgeProps) {
  const severityColors: Record<string, { bg: string; text: string }> = {
    'high': { bg: 'bg-red-200', text: 'text-red-800' },
    'medium-high': { bg: 'bg-orange-200', text: 'text-orange-800' },
    'medium': { bg: 'bg-yellow-200', text: 'text-yellow-800' },
    'low': { bg: 'bg-green-200', text: 'text-green-800' },
    'very-low': { bg: 'bg-blue-200', text: 'text-blue-800' }
  };

  const colors = severityColors[severity] || severityColors['medium'];

  return (
    <span
      className={cn(
        'font-bold rounded capitalize',
        sizeClasses[size],
        colors.bg,
        colors.text,
        className
      )}
    >
      {severity}
    </span>
  );
}

