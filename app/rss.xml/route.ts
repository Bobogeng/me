import type { NextResponse } from "next/server";
import { buildRssFeedResponse } from "@/lib/rss";

export const revalidate = 3600;

export async function GET(): Promise<NextResponse> {
  return buildRssFeedResponse("en");
}
