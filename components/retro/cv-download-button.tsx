"use client";

import { useLocale, useTranslations } from "next-intl";
import { RetroDownloadIcon } from "@/components/icons/retro-ui-icons";
import { RetroButton } from "@/components/retro/retro-button";
import { getCvDownloadProps } from "@/lib/cv";

export function CvDownloadButton({
  labelKey,
  variant = "secondary",
  size = "md",
}: {
  labelKey: "hero.downloadCv" | "about.downloadCv";
  variant?: "primary" | "secondary";
  size?: "md" | "lg";
}): React.JSX.Element {
  const locale = useLocale();
  const t = useTranslations("portfolio");
  const { href, download } = getCvDownloadProps(locale);

  return (
    <RetroButton href={href} download={download} variant={variant} size={size}>
      <RetroDownloadIcon className="size-4" />
      <span>{t(labelKey)}</span>
    </RetroButton>
  );
}
