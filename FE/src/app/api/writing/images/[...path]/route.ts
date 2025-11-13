import { NextRequest, NextResponse } from "next/server";

// Server-side API URL - không expose ra client
// Priority: API_URL (server-side only) > NEXT_PUBLIC_API_URL > default Docker network
const API_BASE_URL =
  process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://api:5050";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> | { path: string[] } }
) {
  try {
    // Handle both Promise and direct params (Next.js 15 compatibility)
    const resolvedParams = params instanceof Promise ? await params : params;
    const { path } = resolvedParams;
    
    if (process.env.NODE_ENV !== "production") {
      console.log("[Image Proxy] Received params:", { path, type: Array.isArray(path) ? 'array' : typeof path });
    }
    
    if (!path || !Array.isArray(path) || path.length === 0) {
      if (process.env.NODE_ENV !== "production") {
        console.error("[Image Proxy] Invalid path:", path);
      }
      return NextResponse.json(
        { error: "Image path is required" },
        { status: 400 }
      );
    }

    // Decode each segment to preserve original file structure
    const decodedPath = path.map((segment) => decodeURIComponent(segment));
    const imagePath = decodedPath.join("/");

    if (!imagePath) {
      return NextResponse.json(
        { error: "Image path is required" },
        { status: 400 }
      );
    }

    // Forward request to backend API endpoint
    const backendUrl = `${API_BASE_URL}/api/demo/images/${imagePath}`;

    if (process.env.NODE_ENV !== "production") {
      console.log("[Image Proxy] Original path:", imagePath);
      console.log("[Image Proxy] Fetching from:", backendUrl);
    }

    const response = await fetch(backendUrl, {
      method: "GET",
      headers: {
        accept: "image/*",
      },
      cache: "no-store",
    });

    if (!response.ok) {
      if (process.env.NODE_ENV !== "production") {
        console.error("[Image Proxy] Failed to fetch image:", response.status);
      }
      return NextResponse.json(
        { error: "Failed to fetch image" },
        { status: response.status }
      );
    }

    // Get image data
    const imageBuffer = await response.arrayBuffer();
    const contentType = response.headers.get("content-type") || "image/png";

    // Return image with proper headers
    return new NextResponse(imageBuffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (error) {
    console.error("Error in image proxy route:", error);
    const errorMessage = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}

