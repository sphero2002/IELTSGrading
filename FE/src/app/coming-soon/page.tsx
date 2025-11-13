"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export default function ComingSoonPage() {
  const router = useRouter();

  return (
    <div className="font-sans min-h-screen p-8 pb-20 gap-16 sm:px-4">
      <main className="flex flex-col gap-[32px] items-center">
        <div className="w-full max-w-4xl">
          <div className="text-center py-12">
            <h1 className="text-4xl font-bold mb-4">Coming Soon</h1>
            <p className="text-lg text-gray-600 mb-8">
              This feature is currently under development and will be available
              soon.
            </p>
            <Button onClick={() => router.push("/")}>Back to Home</Button>
          </div>
        </div>
      </main>
    </div>
  );
}

