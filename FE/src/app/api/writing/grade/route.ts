import { NextRequest, NextResponse } from "next/server";

// Server-side API URL - không expose ra client
const API_BASE_URL =
  process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://api:5050";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();

    // Forward request to backend API
    const response = await fetch(`${API_BASE_URL}/api/demo/grade-essay-v2`, {
      method: "POST",
      body: formData,
      // No timeout for long-running requests
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({
        message: "Failed to grade essay",
      }));
      return NextResponse.json(
        { error: error.message || "Failed to grade essay" },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error in grade API route:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

