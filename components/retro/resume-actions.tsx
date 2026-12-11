"use client";

import { useLocale, useTranslations } from "next-intl";
import { RetroDownloadIcon, RetroPrinterIcon } from "@/components/icons/retro-ui-icons";
import { RetroButton } from "@/components/retro/retro-button";
import { getCvDownloadProps } from "@/lib/cv";

export function ResumeActions(): React.JSX.Element {
  const locale = useLocale();
  const t = useTranslations("portfolio.resume");
  const { href, download } = getCvDownloadProps(locale);

  return (
    <div className="flex flex-wrap items-center gap-3.5 print:hidden">
      <RetroButton href={href} download={download} variant="primary" size="md">
        <RetroDownloadIcon className="size-4" />
        <span>{t("downloadPdf")}</span>
      </RetroButton>

      <RetroButton type="button" variant="secondary" size="md" onClick={() => window.print()}>
        <RetroPrinterIcon className="size-4" />
        <span>{t("printPdf")}</span>
      </RetroButton>
    </div>
  );
}
