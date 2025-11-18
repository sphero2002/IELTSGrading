"use client";

import * as React from "react";

interface WritingContextType {
  showResult: boolean;
  setShowResult: (show: boolean) => void;
}

const WritingContext = React.createContext<WritingContextType | undefined>(
  undefined
);

export function WritingProvider({ children }: { children: React.ReactNode }) {
  const [showResult, setShowResult] = React.useState(false);

  return (
    <WritingContext.Provider value={{ showResult, setShowResult }}>
      {children}
    </WritingContext.Provider>
  );
}

export function useWritingContext() {
  const context = React.useContext(WritingContext);
  if (context === undefined) {
    throw new Error("useWritingContext must be used within WritingProvider");
  }
  return context;
}
