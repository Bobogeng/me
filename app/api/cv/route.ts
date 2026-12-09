import { NextResponse } from "next/server";
import { recordAnalyticsEvent } from "@/lib/analytics/telemetry";
import { getPortfolioContent } from "@/lib/content/repository";
import { CV_PDF_FILENAME } from "@/lib/cv";
import { generateLiveCvPdfBuffer } from "@/lib/cv-pdf";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<NextResponse> {
  const content = await getPortfolioContent();
  const pdfBytes = await generateLiveCvPdfBuffer(content);
  const { searchParams } = new URL(request.url);
  const inline = searchParams.get("inline") === "1";

  void recordAnalyticsEvent("cv_download", "/api/cv");

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${CV_PDF_FILENAME}"`,
      "Cache-Control": "public, max-age=300, stale-while-revalidate=3600",
    },
  });
}
