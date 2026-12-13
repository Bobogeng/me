import { NextResponse } from "next/server";
import { recordAnalyticsEvent } from "@/lib/analytics/telemetry";
import { getPortfolioContent } from "@/lib/content/repository";
import { CV_PDF_FILENAME, CV_PDF_FILENAME_ID } from "@/lib/cv";
import { getCachedLiveCvPdf } from "@/lib/cv-pdf";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<NextResponse> {
  const { searchParams } = new URL(request.url);
  const inline = searchParams.get("inline") === "1";
  const locale = searchParams.get("lang") === "id" ? "id" : "en";
  const filename = locale === "id" ? CV_PDF_FILENAME_ID : CV_PDF_FILENAME;

  const content = await getPortfolioContent();
  const { bytes: pdfBytes, cacheStatus } = await getCachedLiveCvPdf(content, locale);

  void recordAnalyticsEvent("cv_download", "/api/cv");

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${filename}"`,
      "Cache-Control": "public, max-age=300, stale-while-revalidate=3600",
      "X-CV-Cache": cacheStatus,
    },
  });
}
