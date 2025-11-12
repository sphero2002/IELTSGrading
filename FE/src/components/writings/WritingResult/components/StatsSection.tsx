import React from "react";
import { titleCase, formatStatValue } from "../utils";

interface StatsSectionProps {
  stats: Record<string, any> | undefined | null;
  title: string;
  emptyFallback?: string;
}

export const StatsSection: React.FC<StatsSectionProps> = ({
  stats,
  title,
  emptyFallback,
}) => {
  if (!stats || Object.keys(stats).length === 0) {
    if (!emptyFallback) return null;
    return (
      <div className="bg-white rounded-lg p-4 border border-gray-200">
        <h4 className="text-lg font-semibold text-gray-800 mb-3">{title}</h4>
        <div className="text-sm text-gray-500">{emptyFallback}</div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg p-4 border border-gray-200">
      <h4 className="text-lg font-semibold text-gray-800 mb-3">{title}</h4>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {Object.entries(stats).map(([key, value]) => (
          <div
            key={key}
            className="flex items-center justify-between text-sm text-gray-700"
          >
            <span className="text-gray-500">{titleCase(key)}</span>
            <span className="font-semibold text-gray-800">
              {formatStatValue(value)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

