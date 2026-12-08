"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import type {
  CommandPaletteCareer,
  CommandPaletteNote,
  CommandPaletteProject,
} from "@/components/retro/command-palette";
import { OPEN_COMMAND_PALETTE_EVENT, OPEN_INQUIRY_EVENT } from "@/lib/events";

const LazyCommandPalette = dynamic(
  () => import("@/components/retro/command-palette").then((mod) => mod.CommandPalette),
  { ssr: false }
);

const LazyProjectInquiryModal = dynamic(
  () => import("@/components/retro/project-inquiry-modal").then((mod) => mod.ProjectInquiryModal),
  { ssr: false }
);

interface GlobalModalsProps {
  email: string;
  projects: CommandPaletteProject[];
  careers: CommandPaletteCareer[];
  notes: CommandPaletteNote[];
}

/**
 * Tiny <1 KB shell mounted in RootLayout so neither CommandPalette nor
 * ProjectInquiryModal is downloaded or parsed until the user triggers Ctrl+K,
 * clicks SEARCH, or opens the Project Brief modal.
 */
export function GlobalModals({
  email,
  projects,
  careers,
  notes,
}: GlobalModalsProps): React.JSX.Element {
  const [paletteMounted, setPaletteMounted] = useState(false);
  const [inquiryState, setInquiryState] = useState<{ mounted: boolean; subject?: string }>({
    mounted: false,
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (!paletteMounted) {
          setPaletteMounted(true);
        }
      }
    };

    const onOpenPalette = (): void => {
      if (!paletteMounted) {
        setPaletteMounted(true);
      }
    };

    const onOpenInquiry = (evt: Event): void => {
      const detail = (evt as CustomEvent<{ subject?: string }>).detail;
      if (!inquiryState.mounted) {
        setInquiryState({ mounted: true, subject: detail?.subject });
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener(OPEN_COMMAND_PALETTE_EVENT, onOpenPalette);
    window.addEventListener(OPEN_INQUIRY_EVENT, onOpenInquiry);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener(OPEN_COMMAND_PALETTE_EVENT, onOpenPalette);
      window.removeEventListener(OPEN_INQUIRY_EVENT, onOpenInquiry);
    };
  }, [inquiryState.mounted, paletteMounted]);

  return (
    <>
      {paletteMounted ? (
        <LazyCommandPalette
          email={email}
          projects={projects}
          careers={careers}
          notes={notes}
          initialOpen
        />
      ) : null}
      {inquiryState.mounted ? (
        <LazyProjectInquiryModal email={email} initialOpen initialSubject={inquiryState.subject} />
      ) : null}
    </>
  );
}
