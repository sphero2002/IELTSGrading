import { NextRequest, NextResponse } from "next/server";

// Server-side API URL - không expose ra client
// Priority: API_URL (server-side only) > NEXT_PUBLIC_API_URL > default Docker network
const API_BASE_URL =
  process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://api:5050";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { error: "ID is required" },
        { status: 400 }
      );
    }

    // Forward request to backend API
    const backendUrl = `${API_BASE_URL}/api/demo/grading-results/${id}`;
    const response = await fetch(backendUrl, {
        method: "GET",
        headers: {
          accept: "application/json",
        },
      }
    );

    if (!response.ok) {
      if (response.status === 404) {
        return NextResponse.json(
          { error: `Grading result with ID '${id}' not found` },
          { status: 404 }
        );
      }
      const error = await response.json().catch(() => ({
        message: "Failed to fetch grading result",
      }));
      return NextResponse.json(
        { error: error.message || "Failed to fetch grading result" },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error in result detail API route:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

