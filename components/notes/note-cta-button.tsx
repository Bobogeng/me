"use client";

import { RetroSendIcon } from "@/components/icons/retro-ui-icons";
import { useLocale } from "@/components/i18n/locale-provider";
import { RetroButton } from "@/components/retro/retro-button";
import { dispatchOpenInquiry } from "@/lib/events";

export function NoteCtaButton({ subject }: { subject: string }): React.JSX.Element {
  const { t } = useLocale();
  return (
    <RetroButton
      type="button"
      variant="primary"
      size="md"
      onClick={() => dispatchOpenInquiry(subject)}
    >
      <RetroSendIcon className="size-4" />
      <span>{t("notes.ctaButton")}</span>
    </RetroButton>
  );
}
