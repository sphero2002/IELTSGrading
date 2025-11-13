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
      <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
        <h4 className="text-lg font-semibold text-gray-800 mb-4">{title}</h4>
        <div className="text-base text-gray-600">{emptyFallback}</div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
      <h4 className="text-lg font-semibold text-gray-800 mb-4">{title}</h4>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {Object.entries(stats).map(([key, value]) => (
          <div
            key={key}
            className="flex items-center justify-between text-base text-gray-700"
          >
            <span className="text-gray-600">{titleCase(key)}</span>
            <span className="font-semibold text-gray-800">
              {formatStatValue(value)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

