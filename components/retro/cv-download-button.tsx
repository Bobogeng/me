"use client";

import { RetroDownloadIcon } from "@/components/icons/retro-ui-icons";
import { useLocale } from "@/components/i18n/locale-provider";
import { RetroButton } from "@/components/retro/retro-button";
import { getCvDownloadProps } from "@/lib/cv";
import type { TranslationKey } from "@/lib/i18n/translations";

export function CvDownloadButton({
  labelKey,
  variant = "secondary",
  size = "md",
}: {
  labelKey: TranslationKey;
  variant?: "primary" | "secondary";
  size?: "md" | "lg";
}): React.JSX.Element {
  const { locale, t } = useLocale();
  const { href, download } = getCvDownloadProps(locale);

  return (
    <RetroButton href={href} download={download} variant={variant} size={size}>
      <RetroDownloadIcon className="size-4" />
      <span>{t(labelKey)}</span>
    </RetroButton>
  );
}
