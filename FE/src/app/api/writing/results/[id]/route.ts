import { NextRequest, NextResponse } from "next/server";

// Server-side API URL - không expose ra client
const API_BASE_URL =
  process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://api:5050";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    if (!id) {
      return NextResponse.json(
        { error: "ID is required" },
        { status: 400 }
      );
    }

    // Forward request to backend API
    const response = await fetch(
      `${API_BASE_URL}/api/demo/grading-results/${id}`,
      {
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

