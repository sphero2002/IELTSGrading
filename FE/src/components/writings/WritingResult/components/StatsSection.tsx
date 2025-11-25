import React from "react";
import { titleCase, formatStatValue } from "../utils";

interface StatsSectionProps {
  stats: Record<string, any> | undefined | null;
  title: string;
  emptyFallback?: string;
  accent?: "emerald" | "blue" | "purple" | "amber" | "gray";
}

// Icon mapping for common stat keys
const getStatIcon = (key: string): string => {
  const lowerKey = key.toLowerCase();
  if (lowerKey.includes("word") || lowerKey.includes("count")) return "📝";
  if (lowerKey.includes("sentence")) return "📄";
  if (lowerKey.includes("paragraph")) return "📑";
  if (lowerKey.includes("error") || lowerKey.includes("mistake")) return "⚠️";
  if (lowerKey.includes("score") || lowerKey.includes("band")) return "🎯";
  if (lowerKey.includes("vocabulary") || lowerKey.includes("lexical")) return "📚";
  if (lowerKey.includes("grammar")) return "✏️";
  if (lowerKey.includes("coherence") || lowerKey.includes("cohesion")) return "🔗";
  if (lowerKey.includes("task") || lowerKey.includes("response")) return "✅";
  if (lowerKey.includes("time") || lowerKey.includes("duration")) return "⏱️";
  if (lowerKey.includes("percent") || lowerKey.includes("ratio")) return "📊";
  if (lowerKey.includes("average") || lowerKey.includes("mean")) return "📈";
  if (lowerKey.includes("total") || lowerKey.includes("sum")) return "∑";
  if (lowerKey.includes("unique")) return "✨";
  if (lowerKey.includes("complex")) return "🧩";
  return "📌";
};

// Get accent colors based on theme
const getAccentColors = (accent: string) => {
  const colors: Record<string, { bg: string; border: string; text: string; icon: string; value: string }> = {
    emerald: {
      bg: "from-emerald-50 to-white",
      border: "border-emerald-100",
      text: "text-emerald-700",
      icon: "text-emerald-500",
      value: "text-emerald-600",
    },
    blue: {
      bg: "from-blue-50 to-white",
      border: "border-blue-100",
      text: "text-blue-700",
      icon: "text-blue-500",
      value: "text-blue-600",
    },
    purple: {
      bg: "from-purple-50 to-white",
      border: "border-purple-100",
      text: "text-purple-700",
      icon: "text-purple-500",
      value: "text-purple-600",
    },
    amber: {
      bg: "from-amber-50 to-white",
      border: "border-amber-100",
      text: "text-amber-700",
      icon: "text-amber-500",
      value: "text-amber-600",
    },
    gray: {
      bg: "from-gray-50 to-white",
      border: "border-gray-100",
      text: "text-gray-700",
      icon: "text-gray-500",
      value: "text-gray-600",
    },
  };
  return colors[accent] || colors.gray;
};

export const StatsSection: React.FC<StatsSectionProps> = ({
  stats,
  title,
  emptyFallback,
  accent = "gray",
}) => {
  const colors = getAccentColors(accent);

  if (!stats || Object.keys(stats).length === 0) {
    if (!emptyFallback) return null;
    return (
      <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
        <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <span>📊</span>
          {title}
        </h4>
        <div className="text-sm text-gray-500 italic">{emptyFallback}</div>
      </div>
    );
  }

  const entries = Object.entries(stats);

  return (
    <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
      <h4 className="text-lg font-semibold text-gray-800 mb-5 flex items-center gap-2">
        <span>📊</span>
        {title}
      </h4>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {entries.map(([key, value]) => {
          const icon = getStatIcon(key);
          const formattedValue = formatStatValue(value);
          const isNumeric = typeof value === "number";
          
          return (
            <div
              key={key}
              className={`relative overflow-hidden rounded-xl p-4 bg-gradient-to-br ${colors.bg} border ${colors.border} transition-all duration-200 hover:shadow-sm hover:scale-[1.02]`}
            >
              {/* Background decoration */}
              <div className="absolute -right-2 -top-2 text-4xl opacity-10">
                {icon}
              </div>
              
              {/* Content */}
              <div className="relative z-10">
                <div className="flex items-center gap-1.5 mb-2">
                  <span className={`text-sm ${colors.icon}`}>{icon}</span>
                  <span className="text-xs font-medium text-gray-500 uppercase tracking-wide truncate">
                    {titleCase(key)}
                  </span>
                </div>
                <div className={`text-xl font-bold ${isNumeric ? colors.value : "text-gray-700"} truncate`}>
                  {formattedValue}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
