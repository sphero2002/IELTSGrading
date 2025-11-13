import { NextRequest, NextResponse } from "next/server";

// Server-side API URL - không expose ra client
const API_BASE_URL =
  process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://api:5050";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = searchParams.get("page") || "1";
    const pageSize = searchParams.get("pageSize") || "20";

    // Forward request to backend API
    const response = await fetch(
      `${API_BASE_URL}/api/demo/grading-results?page=${page}&pageSize=${pageSize}`,
      {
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

