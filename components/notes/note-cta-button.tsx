"use client";

import { useTranslations } from "next-intl";
import { RetroSendIcon } from "@/components/icons/retro-ui-icons";
import { RetroButton } from "@/components/retro/retro-button";
import { dispatchOpenInquiry } from "@/lib/events";

export function NoteCtaButton({ subject }: { subject: string }): React.JSX.Element {
  const t = useTranslations("notes");
  return (
    <RetroButton
      type="button"
      variant="primary"
      size="md"
      onClick={() => dispatchOpenInquiry(subject)}
    >
      <RetroSendIcon className="size-4" />
      <span>{t("ctaButton")}</span>
    </RetroButton>
  );
}
