"use client";

import { useState } from "react";
import { useLocale } from "next-intl";
import { RetroImageViewer } from "@/components/retro/retro-image-viewer";

export function ZoomableFigure({ src, alt }: { src: string; alt: string }): React.JSX.Element {
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const label = alt || (locale === "id" ? "GAMBAR ARTIKEL" : "EMBEDDED IMAGE");
  const inspectLabel = locale === "id" ? "PERBESAR" : "INSPECT";

  return (
    <>
      <figure className="border-border-strong bg-surface-deep overflow-hidden border">
        <div className="border-border retro-hatch-header flex items-center justify-between gap-2 border-b px-3.5 py-1.5 font-mono text-[10px] uppercase">
          <span className="text-foreground inline-flex items-center gap-2">
            <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
            <span>FIG {"//"} MEDIA</span>
          </span>
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="text-muted-foreground hidden max-w-[260px] truncate sm:inline">
              {label}
            </span>
            <button
              type="button"
              onClick={() => setOpen(true)}
              data-testid="figure-zoom-trigger"
              className="border-border-strong bg-background text-text-secondary hover:border-accent-orange hover:text-accent-orange focus-visible:ring-accent-orange inline-flex cursor-pointer items-center gap-1 border px-2 py-0.5 text-[9.5px] transition-colors outline-none focus-visible:ring-2"
            >
              <span>{inspectLabel}</span>
              <span aria-hidden="true">↗</span>
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={`${inspectLabel}: ${label}`}
          className="bg-background/60 group focus-visible:ring-accent-orange relative block w-full cursor-zoom-in p-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={label}
            loading="lazy"
            decoding="async"
            className="mx-auto max-h-[520px] w-auto max-w-full object-contain transition-transform duration-200 group-hover:scale-[1.01]"
          />
        </button>
        {alt ? (
          <figcaption className="border-border text-muted-foreground border-t px-3.5 py-2 font-mono text-[11px]">
            {alt}
          </figcaption>
        ) : null}
      </figure>

      <RetroImageViewer
        projectTitle={label}
        images={[{ src, alt: label, caption: alt || undefined }]}
        index={0}
        open={open}
        onOpenChange={setOpen}
        onIndexChange={() => undefined}
      />
    </>
  );
}
