"use client";

import { RetroDownloadIcon, RetroPrinterIcon } from "@/components/icons/retro-ui-icons";
import { RetroButton } from "@/components/retro/retro-button";
import { CV_PDF_FILENAME, CV_PDF_PATH } from "@/lib/cv";

export function ResumeActions(): React.JSX.Element {
  return (
    <div className="flex flex-wrap items-center gap-3.5 print:hidden">
      <RetroButton href={CV_PDF_PATH} download={CV_PDF_FILENAME} variant="primary" size="md">
        <RetroDownloadIcon className="size-4" />
        <span>Download PDF</span>
      </RetroButton>

      <RetroButton type="button" variant="secondary" size="md" onClick={() => window.print()}>
        <RetroPrinterIcon className="size-4" />
        <span>Print / Save PDF</span>
      </RetroButton>
    </div>
  );
}
