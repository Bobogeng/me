import { NextResponse } from "next/server";
import { getPortfolioContent, getPublishedNotes } from "@/lib/content/repository";
import { buildLlmsSummaryText } from "@/lib/llms";

export async function GET(): Promise<NextResponse> {
  const [content, notes] = await Promise.all([getPortfolioContent(), getPublishedNotes()]);

  return new NextResponse(buildLlmsSummaryText(content, notes), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
}
