import { NextRequest, NextResponse } from "next/server";

// Server-side API URL - không expose ra client
// Priority: API_URL (server-side only) > NEXT_PUBLIC_API_URL > default Docker network
const API_BASE_URL =
  process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://api:5050";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = searchParams.get("page") || "1";
    const pageSize = searchParams.get("pageSize") || "20";
    const task = searchParams.get("task");

    // Build backend URL with query parameters
    const backendParams = new URLSearchParams({
      page,
      pageSize,
    });
    
    if (task) {
      backendParams.append("task", task);
    }

    // Forward request to backend API
    const backendUrl = `${API_BASE_URL}/api/demo/grading-results?${backendParams.toString()}`;
    const response = await fetch(backendUrl, {
        method: "GET",
        headers: {
          accept: "application/json",
        },
      }
    );

    if (!response.ok) {
      const error = await response.json().catch(() => ({
        message: "Failed to fetch grading results list",
      }));
      return NextResponse.json(
        { error: error.message || "Failed to fetch grading results list" },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error in results list API route:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

