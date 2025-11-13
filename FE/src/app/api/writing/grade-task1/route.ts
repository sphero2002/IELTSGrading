import { NextRequest, NextResponse } from "next/server";

// Server-side API URL - không expose ra client
// Priority: API_URL (server-side only) > NEXT_PUBLIC_API_URL > default Docker network
const API_BASE_URL =
  process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://api:5050";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();

    // Log API URL for debugging (only in development)
    if (process.env.NODE_ENV !== "production") {
      console.log("[API Route] Using API_BASE_URL:", API_BASE_URL);
    }

    // Forward request to backend API
    const backendUrl = `${API_BASE_URL}/api/demo/grade-essay-task1-v2`;
    const response = await fetch(backendUrl, {
      method: "POST",
      body: formData,
      // No timeout for long-running requests
    });

    if (!response.ok) {
      const errorText = await response.text();
      let error;
      try {
        error = JSON.parse(errorText);
      } catch {
        error = { message: errorText || "Failed to grade essay" };
      }
      
      if (process.env.NODE_ENV !== "production") {
        console.error("[API Route] Backend error:", error);
        console.error("[API Route] Response status:", response.status);
      }
      
      return NextResponse.json(
        { error: error.message || error.error || "Failed to grade essay" },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error in grade-task1 API route:", error);
    const errorMessage = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json(
      { error: errorMessage, details: error instanceof Error ? error.stack : undefined },
      { status: 500 }
    );
  }
}

