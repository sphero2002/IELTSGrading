"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import Header from "@/components/layout/Header";
import { WritingProvider, useWritingContext } from "./WritingContext";

function WritingLayoutContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { showResult } = useWritingContext();

  // Hide header on results pages (pathname) or when showing result component (showResult)
  const shouldHideHeader = pathname?.includes("/results") || showResult;

  return (
    <>
      {!shouldHideHeader && <Header />}
      {children}
    </>
  );
}

export default function WritingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <WritingProvider>
      <WritingLayoutContent>{children}</WritingLayoutContent>
    </WritingProvider>
  );
}
